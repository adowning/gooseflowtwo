package com.futex.cashflow;

import android.util.Log;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import android.util.Base64;

@CapacitorPlugin(name = "MyUpdater")
public class MyUpdaterPlugin extends Plugin {

    private static final String TAG = "MyUpdaterPlugin";

    /**
     * Downloads an update file directly from the server to the device's file system,
     * avoiding passing large blobs over the Capacitor bridge.
     */
    @PluginMethod
    public void downloadUpdate(PluginCall call) {
        String urlString = call.getString("url");
        if (urlString == null) {
            call.reject("Must provide a 'url'");
            return;
        }

        new Thread(() -> {
            try {
                URL url = new URL(urlString);
                HttpURLConnection connection = (HttpURLConnection) url.openConnection();
                connection.connect();

                // Determine file path
                File dir = getContext().getCacheDir();
                File file = new File(dir, "update.zip");

                InputStream input = new BufferedInputStream(url.openStream(), 8192);
                FileOutputStream output = new FileOutputStream(file);

                byte[] data = new byte[8192];
                int count;
                while ((count = input.read(data)) != -1) {
                    output.write(data, 0, count);
                }

                output.flush();
                output.close();
                input.close();

                Log.d(TAG, "Update downloaded successfully to: " + file.getAbsolutePath());

                JSObject ret = new JSObject();
                ret.put("path", file.getAbsolutePath());
                call.resolve(ret);
            } catch (Exception e) {
                Log.e(TAG, "Download failed", e);
                call.reject("Download failed: " + e.getMessage());
            }
        }).start();
    }

    /**
     * Saves base64 encoded string from JS to the device's file system.
     */
    @PluginMethod
    public void saveBlob(PluginCall call) {
        String base64Data = call.getString("data");
        if (base64Data == null) {
            call.reject("Must provide 'data' in base64");
            return;
        }

        new Thread(() -> {
            try {
                // Determine file path
                File dir = getContext().getCacheDir();
                File file = new File(dir, "update.zip");

                byte[] decodedBytes = Base64.decode(base64Data, Base64.DEFAULT);
                FileOutputStream output = new FileOutputStream(file);
                output.write(decodedBytes);
                output.flush();
                output.close();

                JSObject ret = new JSObject();
                ret.put("path", file.getAbsolutePath());
                call.resolve(ret);
            } catch (Exception e) {
                Log.e(TAG, "Save failed", e);
                call.reject("Save failed: " + e.getMessage());
            }
        }).start();
    }

    /**
     * Unpacks the downloaded zip file into a target directory.
     * This fulfills the requirement: "unpack the downloaded zip"
     */
    @PluginMethod
    public void applyUpdate(PluginCall call) {
        String path = call.getString("path");
        if (path == null) {
            // Check if the first param is a string (e.g. MyUpdaterPlugin.applyUpdate(downloadedFilePath))
            path = call.getString("path", call.getString("0")); 
            if (path == null) {
                call.reject("Must provide a 'path'");
                return;
            }
        }

        final String finalPath = path;

        new Thread(() -> {
            try {
                File zipFile = new File(finalPath);
                if (!zipFile.exists()) {
                    call.reject("Update file does not exist at path: " + finalPath);
                    return;
                }

                File targetDir = new File(getContext().getFilesDir(), "www");
                if (!targetDir.exists()) {
                    targetDir.mkdirs();
                }

                unzip(zipFile, targetDir);

                Log.d(TAG, "Update unpacked successfully to: " + targetDir.getAbsolutePath());

                JSObject ret = new JSObject();
                ret.put("success", true);
                ret.put("targetDir", targetDir.getAbsolutePath());
                call.resolve(ret);
            } catch (Exception e) {
                Log.e(TAG, "Apply update failed", e);
                call.reject("Apply update failed: " + e.getMessage());
            }
        }).start();
    }

    private void unzip(File zipFile, File targetDirectory) throws Exception {
        ZipInputStream zis = new ZipInputStream(new BufferedInputStream(new FileInputStream(zipFile)));
        ZipEntry ze;
        byte[] buffer = new byte[8192];
        int count;

        while ((ze = zis.getNextEntry()) != null) {
            File file = new File(targetDirectory, ze.getName());
            
            // Security constraint: Check for path traversal vulnerabilities
            String canonicalPath = file.getCanonicalPath();
            if (!canonicalPath.startsWith(targetDirectory.getCanonicalPath())) {
                throw new SecurityException("Zip extraction path rejected: " + ze.getName());
            }

            File dir = ze.isDirectory() ? file : file.getParentFile();
            if (!dir.isDirectory() && !dir.mkdirs()) {
                throw new Exception("Failed to ensure directory: " + dir.getAbsolutePath());
            }
            if (ze.isDirectory()) continue;
            
            FileOutputStream fout = new FileOutputStream(file);
            while ((count = zis.read(buffer)) != -1) {
                fout.write(buffer, 0, count);
            }
            fout.close();
            zis.closeEntry();
        }
        zis.close();
    }
}
