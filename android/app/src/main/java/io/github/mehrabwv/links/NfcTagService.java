package io.github.mehrabwv.links;

import android.nfc.cardemulation.HostApduService;
import android.os.Bundle;

import java.nio.charset.StandardCharsets;
import java.util.Arrays;

/**
 * Makes this phone behave like an NFC tag (an "NFC Forum Type 4 tag") that holds one web link.
 * When another phone touches this one, it reads the link and opens it, exactly as if it had
 * tapped a sticker tag.
 *
 * It only answers while the app is open on screen (MainActivity turns {@link #sharing} on and off),
 * so the phone doesn't hand out your link while it's in your pocket.
 *
 * How a phone reads a Type 4 tag (each step is one "APDU" command and our reply):
 *   1. SELECT the NDEF tag application (ID D2760000850101)  -> OK
 *   2. SELECT the "capability container" file (E103)        -> OK, then READ it: where the link file is
 *   3. SELECT the NDEF file (E104)                           -> OK, then READ it: the link itself
 */
public class NfcTagService extends HostApduService {

    /** True only while the app is open. */
    static volatile boolean sharing = false;
    /** The link phones receive. MainActivity sets it (the page, or the QR currently shown). */
    static volatile String link = MainActivity.SITE;

    private static final byte[] OK = {(byte) 0x90, 0x00};
    private static final byte[] NOT_FOUND = {0x6A, (byte) 0x82};
    private static final byte[] FAILED = {0x6F, 0x00};

    private static final byte[] NDEF_APP_ID = {(byte) 0xD2, 0x76, 0x00, 0x00, (byte) 0x85, 0x01, 0x01};
    private static final int CC_FILE = 0xE103;
    private static final int NDEF_FILE = 0xE104;

    /** Capability container: says "the link is in file E104, up to 0x0800 bytes, read-only". */
    private static final byte[] CC = {
            0x00, 0x0F,             // this file is 15 bytes long
            0x20,                   // Type 4 tag spec version 2.0
            0x00, (byte) 0xFF,      // max bytes we send per read
            0x00, (byte) 0xFF,      // max bytes we accept per write
            0x04, 0x06,             // "NDEF file control" block, 6 bytes:
            (byte) 0xE1, 0x04,      //   file ID E104
            0x08, 0x00,             //   max size 2048 bytes
            0x00,                   //   anyone may read
            (byte) 0xFF             //   nobody may write
    };

    private int selectedFile = 0;
    private byte[] ndefFile = new byte[0];

    @Override
    public byte[] processCommandApdu(byte[] apdu, Bundle extras) {
        if (!sharing || apdu == null || apdu.length < 4) return NOT_FOUND;

        int ins = apdu[1] & 0xFF;
        int p1 = apdu[2] & 0xFF;
        int p2 = apdu[3] & 0xFF;

        // SELECT (by app ID, or by file ID)
        if (ins == 0xA4) {
            if (p1 == 0x04 && apdu.length >= 5 + NDEF_APP_ID.length) {
                byte[] id = Arrays.copyOfRange(apdu, 5, 5 + NDEF_APP_ID.length);
                if (!Arrays.equals(id, NDEF_APP_ID)) return NOT_FOUND;
                selectedFile = 0;
                ndefFile = buildNdefFile(link); // read the link fresh for each tap
                return OK;
            }
            if (p1 == 0x00 && apdu.length >= 7) {
                int file = ((apdu[5] & 0xFF) << 8) | (apdu[6] & 0xFF);
                if (file == CC_FILE || file == NDEF_FILE) {
                    selectedFile = file;
                    return OK;
                }
                return NOT_FOUND;
            }
            return NOT_FOUND;
        }

        // READ BINARY: send part of the selected file
        if (ins == 0xB0) {
            byte[] file = selectedFile == CC_FILE ? CC : selectedFile == NDEF_FILE ? ndefFile : null;
            if (file == null) return NOT_FOUND;
            int offset = (p1 << 8) | p2;
            int length = apdu.length > 4 ? (apdu[4] & 0xFF) : 0;
            if (length == 0) length = 256;
            if (offset > file.length) return FAILED;
            int end = Math.min(file.length, offset + length);
            byte[] reply = new byte[end - offset + 2];
            System.arraycopy(file, offset, reply, 0, end - offset);
            reply[reply.length - 2] = (byte) 0x90;
            reply[reply.length - 1] = 0x00;
            return reply;
        }

        return NOT_FOUND;
    }

    @Override
    public void onDeactivated(int reason) {
        selectedFile = 0;
    }

    /** The NDEF file: a 2-byte length, then one NDEF "URI" record holding the link. */
    static byte[] buildNdefFile(String url) {
        byte prefix = 0x00;              // URI record prefix codes save space:
        String rest = url;
        if (url.startsWith("https://")) { prefix = 0x04; rest = url.substring(8); }
        else if (url.startsWith("http://")) { prefix = 0x03; rest = url.substring(7); }
        else if (url.startsWith("mailto:")) { prefix = 0x06; rest = url.substring(7); }
        byte[] text = rest.getBytes(StandardCharsets.UTF_8);
        int payloadLength = 1 + text.length;

        byte[] record;
        if (payloadLength <= 255) {
            // header: first+last record, short record, well-known type
            record = new byte[3 + 1 + payloadLength];
            record[0] = (byte) 0xD1;
            record[1] = 0x01;                     // type length
            record[2] = (byte) payloadLength;
            record[3] = 'U';                      // type: URI
            record[4] = prefix;
            System.arraycopy(text, 0, record, 5, text.length);
        } else {
            // long record: 4-byte payload length
            record = new byte[6 + 1 + payloadLength];
            record[0] = (byte) 0xC1;
            record[1] = 0x01;
            record[2] = (byte) (payloadLength >>> 24);
            record[3] = (byte) (payloadLength >>> 16);
            record[4] = (byte) (payloadLength >>> 8);
            record[5] = (byte) payloadLength;
            record[6] = 'U';
            record[7] = prefix;
            System.arraycopy(text, 0, record, 8, text.length);
        }

        byte[] file = new byte[2 + record.length];
        file[0] = (byte) (record.length >>> 8);
        file[1] = (byte) record.length;
        System.arraycopy(record, 0, file, 2, record.length);
        return file;
    }
}
