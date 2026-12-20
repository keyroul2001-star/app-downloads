package my.kai.mychecklist;

import android.app.Activity;
import android.content.*;
import android.content.pm.*;
import android.net.*;
import android.os.Build;
import android.provider.Settings;
import android.util.Base64;
import android.widget.Toast;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.cert.CertificateFactory;
import javax.net.ssl.HttpsURLConnection;
import org.json.*;

final class Updater {
    private static final String BASE="https://raw.githubusercontent.com/keyroul2001-star/app-downloads/main/mychecklist/";
    interface Listener{void changed(JSONObject event);}
    private final Activity ctx;
    private final Listener listener;
    private final File apk;
    private JSONObject release;
    private JSONObject state=message("idle",null);
    private String version,sha,notes;
    private long size;
    private int code;
    Updater(Activity ctx,Listener listener){
        this.ctx=ctx;this.listener=listener;apk=UpdateProvider.file(ctx);
    }
    private static JSONObject message(String phase,String msg){
        try{return new JSONObject().put("phase",phase).put("message",msg);}
        catch(JSONException e){throw new IllegalArgumentException(e);}
    }
    private JSONObject set(String phase,String msg){
        JSONObject obj=message(phase,msg);
        if(release!=null)try{obj.put("code",code).put("version",version).put("notes",notes).put("size",size);}catch(JSONException ignored){}
        return state=obj;
    }
    JSONObject status(){return state;}
    private boolean offline(){
        ConnectivityManager c=ctx.getSystemService(ConnectivityManager.class);
        return c!=null&&c.getActiveNetwork()==null;
    }
    private HttpsURLConnection open(String path)throws IOException{
        HttpsURLConnection c=(HttpsURLConnection)new URL(BASE+path).openConnection();
        c.setConnectTimeout(6500);c.setReadTimeout(12000);c.setUseCaches(false);c.setInstanceFollowRedirects(false);
        c.setRequestProperty("Accept-Encoding","identity");
        return c;
    }
    private PackageInfo self()throws Exception{
        return ctx.getPackageManager().getPackageInfo(ctx.getPackageName(),PackageManager.GET_SIGNATURES);
    }
    private static void require(boolean yes)throws Exception{
        if(!yes)throw new java.security.GeneralSecurityException("Release mismatch");
    }
    private String manifest()throws IOException{
        HttpsURLConnection c=open("latest.json?check="+System.currentTimeMillis()/60000L);
        c.setRequestProperty("Cache-Control","no-cache");
        try{
            if(c.getResponseCode()!=200)throw new IOException();
            try(InputStream in=c.getInputStream();ByteArrayOutputStream buf=new ByteArrayOutputStream()){
                byte[] data=new byte[1024];int n;
                while((n=in.read(data))!=-1){buf.write(data,0,n);if(buf.size()>32768)throw new IOException();}
                return buf.toString("UTF-8");
            }
        }finally{c.disconnect();}
    }
    private JSONObject inspect(String text)throws Exception{
        JSONObject envelope=new JSONObject(text);
        byte[] data=Base64.decode(envelope.getString("payload"),Base64.DEFAULT);
        PackageInfo current=self();
        java.security.Signature verifier=java.security.Signature.getInstance("SHA256withRSA");
        verifier.initVerify(CertificateFactory.getInstance("X.509").generateCertificate(
            new ByteArrayInputStream(current.signatures[0].toByteArray())).getPublicKey());
        verifier.update(data);
        require(verifier.verify(Base64.decode(envelope.getString("signature"),Base64.DEFAULT)));
        JSONObject r=new JSONObject(new String(data,StandardCharsets.UTF_8));
        require(ctx.getPackageName().equals(r.getString("package")));
        code=r.getInt("code");
        version=r.getString("version");size=r.getLong("size");sha=r.getString("sha256");notes=r.getString("notes");
        require(version.matches("[0-9]+\\.[0-9]+\\.[0-9]+")&&size>0&&size<=128L*1024*1024&&sha.matches("[a-f0-9]{64}"));
        if(code<=current.versionCode)return set("current","Anda menggunakan MyChecklist versi terkini.");
        if(r.getInt("minSdk")>Build.VERSION.SDK_INT)return set("unsupported","Versi ini memerlukan Android yang lebih baharu.");
        release=r;
        if(apk.exists()){
            try{verify(apk);return set("ready",null);}catch(Exception e){apk.delete();}
        }
        return set("offer",null);
    }
    JSONObject check(){
        release=null;
        try{
            if(offline())return set("offline","Tiada internet. Senarai masih boleh digunakan.");
            try{return inspect(manifest());}
            catch(IOException e){Thread.sleep(900);return inspect(manifest());}
        }catch(Exception e){return set(offline()?"offline":"failed","Semakan versi tidak berjaya. Senarai masih boleh digunakan.");}
    }
    private void verify(File file)throws Exception{
        require(release!=null&&file.length()==size);
        MessageDigest md=MessageDigest.getInstance("SHA-256");
        try(InputStream in=new FileInputStream(file)){
            byte[] buf=new byte[32768];int n;
            while((n=in.read(buf))!=-1)md.update(buf,0,n);
        }
        require(sha.equals(String.format(java.util.Locale.ROOT,"%064x",new java.math.BigInteger(1,md.digest()))));
        PackageInfo p=ctx.getPackageManager().getPackageArchiveInfo(file.getPath(),PackageManager.GET_SIGNATURES),now=self();
        require(p!=null&&p.packageName.equals(now.packageName)&&p.versionCode==code&&code>now.versionCode
            &&version.equals(p.versionName)&&p.applicationInfo.minSdkVersion<=Build.VERSION.SDK_INT
            &&p.signatures!=null&&p.signatures.length==1&&p.signatures[0].equals(now.signatures[0]));
    }
    void verifyReady()throws Exception{
        try{require("ready".equals(state.optString("phase")));verify(apk);}
        catch(Exception e){set("failed","Fail perlu dimuat turun semula.");throw e;}
    }
    private void fetch(File partial)throws Exception{
        long offset=partial.length();
        if(offset==size)return;
        if(offset>size){partial.delete();offset=0;}
        HttpsURLConnection c=open("MyChecklist-"+version+".apk");
        try{
            if(offset>0)c.setRequestProperty("Range","bytes="+offset+"-");
            int status=c.getResponseCode();
            if(status==200)offset=0;
            else if(status==206&&offset>0){
                String expected="bytes "+offset+"-"+(size-1)+"/"+size;
                if(!expected.equals(c.getHeaderField("Content-Range"))){partial.delete();throw new IOException();}
            }else{if(status==416)partial.delete();throw new IOException();}
            if(c.getContentLengthLong()!=-1&&c.getContentLengthLong()!=size-offset)throw new IOException();
            try(InputStream in=c.getInputStream();FileOutputStream out=new FileOutputStream(partial,offset>0)){
                int n,last=-1;
                byte[] bytes=new byte[32768];
                while((n=in.read(bytes))!=-1){
                    if(Thread.interrupted())throw new InterruptedException();
                    offset+=n;require(offset<=size);
                    out.write(bytes,0,n);
                    int pct=(int)(offset*100/size);
                    if(pct!=last){listener.changed(set("downloading",null).put("percent",pct));last=pct;}
                }
                out.getFD().sync();
                if(offset!=size)throw new IOException();
            }
        }finally{c.disconnect();}
    }
    void download(){
        if(release==null||!"offer".equals(state.optString("phase"))){listener.changed(state);return;}
        File partial=new File(ctx.getCacheDir(),sha+".part.apk");
        File[] old=ctx.getCacheDir().listFiles((dir,name)->name.endsWith(".part.apk"));
        if(old!=null)for(File file:old)if(!file.equals(partial))file.delete();
        try{
            set("downloading",null);
            for(int i=0;i<3;i++){
                try{fetch(partial);break;}
                catch(IOException e){if(i==2)throw e;Thread.sleep(900L<<i);}
            }
            try{verify(partial);}catch(Exception bad){partial.delete();throw bad;}
            if(!partial.renameTo(apk))throw new IOException();
            listener.changed(set("ready",null));
        }catch(Exception e){listener.changed(set("failed","Muat turun atau pengesahan gagal. Cuba semula."));}
    }
    void install(){
        if(!ctx.getPackageManager().canRequestPackageInstalls()){
            Toast.makeText(ctx,"Benarkan pemasangan, kemudian tekan Pasang sekarang sekali lagi.",Toast.LENGTH_LONG).show();
            ctx.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,Uri.parse("package:"+ctx.getPackageName())));
        }else{
            ctx.startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(UpdateProvider.URI,UpdateProvider.MIME)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
        }
    }
}
