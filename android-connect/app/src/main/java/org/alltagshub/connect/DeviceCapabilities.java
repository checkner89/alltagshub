package org.alltagshub.connect;

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.provider.Settings;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

/** Device discovery only. No permission prompts, data reads or sensor automation. */
public final class DeviceCapabilities {
    private DeviceCapabilities() {}
    public static Map<String,Boolean> inspect(Context context) {
        PackageManager pm=context.getPackageManager();
        Map<String,Boolean> result=new LinkedHashMap<>();
        result.put("cameraHardware",pm.hasSystemFeature(PackageManager.FEATURE_CAMERA_ANY));
        result.put("androidDocumentPicker",true); // Android Storage Access Framework, API 19+
        result.put("notificationsImplemented",false);
        result.put("nativeCalendarImplemented",false);
        result.put("haSensorsLocal",false);
        result.put("standaloneStorage",false);
        return Collections.unmodifiableMap(result);
    }
    /** A future caller must provide explicit user action before launching this intent. */
    public static Intent documentPicker(String mime) {
        if(!"application/pdf".equals(mime)&&!"image/*".equals(mime)&&!"application/zip".equals(mime))
            throw new IllegalArgumentException("Unsupported file type");
        return new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
            .setType(mime).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
    }
}
