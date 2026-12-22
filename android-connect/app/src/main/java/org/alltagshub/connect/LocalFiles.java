package org.alltagshub.connect;

import android.content.Context;
import android.util.AtomicFile;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;

/** Session, offline copy and waiting changes: encrypted, outside of every backup, gone after signing out. */
final class LocalFiles implements Household.Store {
    private static final int LIMIT=4<<20;
    private final File folder;
    private final CredentialVault vault=new CredentialVault();
    LocalFiles(Context context){folder=new File(context.getNoBackupFilesDir(),"household");}
    private AtomicFile file(String name){return new AtomicFile(new File(folder,name));}
    @Override public byte[] read(String name){
        AtomicFile file=file(name);
        if(!file.getBaseFile().exists())return null;
        try(FileInputStream in=file.openRead()){return vault.open(name,DraftContent.read(in,LIMIT+64),LIMIT);}
        // A lost key or a damaged file cannot be repaired. It counts as not there.
        catch(Exception e){return null;}
    }
    @Override public void write(String name,byte[] data)throws Exception{
        byte[] sealed=vault.seal(name,data,LIMIT);
        if(!folder.isDirectory()&&!folder.mkdirs()&&!folder.isDirectory())throw new IOException("No storage");
        AtomicFile file=file(name);FileOutputStream out=file.startWrite();
        try{out.write(sealed);file.finishWrite(out);}catch(IOException e){file.failWrite(out);throw e;}
    }
    @Override public void delete(String name){file(name).delete();}
    @Override public void clear(){
        File[] files=folder.listFiles();
        if(files!=null)for(File f:files)f.delete();
        try{vault.clear();}catch(Exception ignored){/* The files are gone already. */}
    }
}
