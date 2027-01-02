package app.ziyouxing.blueglass;
import android.content.*;
import android.database.*;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.*;

/** Only the fixed, checked APK can be shared with the system installer. */
public final class UpdateProvider extends ContentProvider {
  @Override public boolean onCreate(){return true;}
  private boolean valid(Uri uri){return ("content://"+AppUpdates.AUTHORITY+"/update.apk").equals(uri.toString());}
  @Override public String getType(Uri uri){return valid(uri)?"application/vnd.android.package-archive":null;}
  @Override public ParcelFileDescriptor openFile(Uri uri,String mode)throws FileNotFoundException{
    if(!valid(uri)||!"r".equals(mode))throw new FileNotFoundException();
    return ParcelFileDescriptor.open(AppUpdates.apk(getContext()),ParcelFileDescriptor.MODE_READ_ONLY);
  }
  @Override public Cursor query(Uri uri,String[] columns,String selection,String[] args,String order){
    if(!valid(uri))return null;
    if(columns==null)columns=new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE};
    MatrixCursor result=new MatrixCursor(columns,1);
    MatrixCursor.RowBuilder row=result.newRow();
    for(String name:columns){
      if(OpenableColumns.DISPLAY_NAME.equals(name))row.add("Ziyouxing.apk");
      else if(OpenableColumns.SIZE.equals(name))row.add(AppUpdates.apk(getContext()).length());
      else row.add(null);
    }
    return result;
  }
  @Override public Uri insert(Uri uri,ContentValues values){throw new UnsupportedOperationException();}
  @Override public int delete(Uri uri,String where,String[] args){throw new UnsupportedOperationException();}
  @Override public int update(Uri uri,ContentValues values,String where,String[] args){throw new UnsupportedOperationException();}
}
