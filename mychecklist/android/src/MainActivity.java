package my.kai.mychecklist;

import android.app.Activity;
import android.content.*;
import android.graphics.Color;
import android.net.Uri;
import android.os.*;
import android.view.*;
import android.webkit.*;
import org.json.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.*;

public final class MainActivity extends Activity {
    private static final String ORIGIN="https://appassets.androidplatform.net/";
    private final ExecutorService storage=Executors.newSingleThreadExecutor();
    private final ExecutorService network=Executors.newSingleThreadExecutor();
    private WebView web;
    private ChecklistStore db;
    private Updater updater;
    private int exportId;
    private String exportText;
    private ValueCallback<Uri[]> chooser;
    private volatile boolean dead;
    private final Handler main=new Handler(Looper.getMainLooper());

    @Override protected void onCreate(Bundle saved){
        super.onCreate(saved);
        db=new ChecklistStore(getApplicationContext());
        updater=new Updater(this, obj->js("window.mcUpdate&&window.mcUpdate("+obj+")"));
        web=new WebView(this);
        web.setBackgroundColor(Color.rgb(16,16,16));
        web.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_YES);
        android.widget.FrameLayout frame=new android.widget.FrameLayout(this);
        frame.addView(web,new android.widget.FrameLayout.LayoutParams(-1,-1));
        if(Build.VERSION.SDK_INT>=30){
            getWindow().setDecorFitsSystemWindows(false);
            frame.setOnApplyWindowInsetsListener((v,w)->{
                android.graphics.Insets i=w.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
                v.setPadding(i.left,i.top,i.right,i.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(frame);
        WebSettings s=web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setSupportMultipleWindows(false);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        s.setTextZoom(Math.min(150,Math.max(90,Math.round(getResources().getConfiguration().fontScale*100))));
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest req){return true;}
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest req){
                Uri u=req.getUrl();
                String p=u.getPath();
                if(u.toString().startsWith(ORIGIN)&&"GET".equals(req.getMethod())&&p!=null
                    &&p.matches("/[a-zA-Z0-9_./-]+")&&!p.contains("..")&&!p.contains("//")){
                    String type=mime(p);
                    if(type!=null)try{
                        InputStream input=getAssets().open(p.substring(1));
                        return new WebResourceResponse(type,type.startsWith("image/")||type.startsWith("font/")?null:"UTF-8",input);
                    }catch(IOException ignored){}
                }
                return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",null,new ByteArrayInputStream(new byte[0]));
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> result,FileChooserParams params){
                if(chooser!=null)chooser.onReceiveValue(null);
                chooser=result;
                try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"),12);}
                catch(Exception e){chooser.onReceiveValue(null);chooser=null;}
                return true;
            }
            @Override public boolean onConsoleMessage(ConsoleMessage msg){
                if(msg.messageLevel()==ConsoleMessage.MessageLevel.ERROR)
                    android.util.Log.e("MyChecklist","WebView script error at line "+msg.lineNumber());
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(),"MyChecklistNative");
        web.loadUrl(ORIGIN+"index.html");
    }
    private static String mime(String path){
        if(path.endsWith(".js"))return "application/javascript";
        if(path.endsWith(".html"))return "text/html";
        if(path.endsWith(".css"))return "text/css";
        if(path.endsWith(".svg"))return "image/svg+xml";
        if(path.endsWith(".png"))return "image/png";
        if(path.endsWith(".webp"))return "image/webp";
        if(path.endsWith(".ttf"))return "font/ttf";
        if(path.endsWith(".webmanifest"))return "application/manifest+json";
        return null;
    }
    private void js(String script){
        main.post(()->{if(!dead)web.evaluateJavascript(script,null);});
    }
    private void reply(int id,boolean ok,Object val){
        js("window.mcReply&&window.mcReply("+id+","+ok+","+new JSONArray().put(val)+"[0])");
    }
    final class Bridge {
        @JavascriptInterface public void pulse(){
            main.post(()->{if(!dead)web.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK);});
        }
        @JavascriptInterface public void request(int id,String action,String input){
            if(dead||action==null)return;
            boolean disk=action.equals("read")||action.equals("write")||action.equals("export");
            try{(disk?storage:network).execute(()->{
                try{
                    switch(action){
                        case "read":reply(id,true,db.read());break;
                        case "write":reply(id,true,db.write(new JSONObject(input)));break;
                        case "export":
                            String text=new JSONObject(input).getString("text");
                            main.post(()->export(id,text));break;
                        case "check":reply(id,true,updater.check());break;
                        case "status":reply(id,true,updater.status());break;
                        case "download":reply(id,true,true);updater.download();break;
                        case "install":
                            updater.verifyReady();
                            main.post(()->{
                                try{if(!dead){updater.install();reply(id,true,true);}}
                                catch(Exception ex){reply(id,false,"Pemasang tidak dapat dibuka.");}
                            });
                            break;
                        default:reply(id,false,"Arahan tidak sah.");
                    }
                }catch(Exception e){
                    reply(id,false,"CONFLICT".equals(e.getMessage())?"CONFLICT":disk?"Storan tidak tersedia.":"Semakan gagal. Cuba lagi nanti.");
                }
            });}catch(RejectedExecutionException ignored){}
        }
    }
    private void export(int id,String text){
        if(dead)return;
        if(exportText!=null){reply(id,false,"Eksport sedang berjalan.");return;}
        exportText=text;exportId=id;
        try{startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
            .setType("application/json").putExtra(Intent.EXTRA_TITLE,"MyChecklist-"+System.currentTimeMillis()+".json"),11);}
        catch(Exception e){exportText=null;reply(id,false,"Fail tidak dapat dicipta.");}
    }
    @Override protected void onActivityResult(int req,int result,Intent data){
        super.onActivityResult(req,result,data);
        Uri uri=result==RESULT_OK&&data!=null?data.getData():null;
        if(req==12&&chooser!=null){
            ValueCallback<Uri[]> cb=chooser;chooser=null;
            cb.onReceiveValue(uri!=null&&"content".equals(uri.getScheme())?new Uri[]{uri}:null);
        }
        if(req==11&&exportText!=null){
            String text=exportText;int id=exportId;exportText=null;
            if(uri==null){reply(id,false,"Eksport dibatalkan.");return;}
            storage.execute(()->{
                try(OutputStream out=getContentResolver().openOutputStream(uri,"wt")){
                    out.write(text.getBytes(StandardCharsets.UTF_8));out.flush();
                }catch(Exception e){reply(id,false,"Sandaran tidak dapat ditulis.");return;}
                reply(id,true,true);
            });
        }
    }
    @Override public void onBackPressed(){
        web.evaluateJavascript("!!(window.mcBack&&window.mcBack())",result->{if("false".equals(result))finish();});
    }
    @Override protected void onPause(){
        web.evaluateJavascript("window.mcPause&&window.mcPause()",null);
        web.onPause();super.onPause();
    }
    @Override protected void onStop(){
        web.evaluateJavascript("window.mcBackground&&window.mcBackground()",null);
        super.onStop();
    }
    @Override protected void onResume(){
        super.onResume();web.onResume();
        web.evaluateJavascript("window.mcForeground&&window.mcForeground()",null);
    }
    @Override protected void onDestroy(){
        dead=true;
        storage.execute(()->db.close());storage.shutdown();network.shutdownNow();
        if(web.getParent() instanceof ViewGroup)((ViewGroup)web.getParent()).removeView(web);
        web.destroy();super.onDestroy();
    }
}
