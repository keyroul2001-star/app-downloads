package my.kai.mychecklist;

import android.content.Context;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.sqlite.*;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import org.json.*;

final class ChecklistStore extends SQLiteOpenHelper {
    ChecklistStore(Context context) {
        super(context, "mychecklist.db", null, 1);
        setWriteAheadLoggingEnabled(true);
    }
    public void onCreate(SQLiteDatabase db) {
        db.execSQL("CREATE TABLE folders(id TEXT PRIMARY KEY, data TEXT NOT NULL)");
        db.execSQL("CREATE TABLE meta(id INTEGER PRIMARY KEY, revision INTEGER NOT NULL, ordering TEXT NOT NULL)");
        db.execSQL("INSERT INTO meta VALUES(1,0,'[]')");
    }
    @Override public void onUpgrade(SQLiteDatabase db, int from, int to) {
        // A new schema requires a tested, explicit migration. Never recreate user tables on error.
        throw new SQLiteException("Migrasi belum tersedia");
    }
    private long version(SQLiteDatabase db) {
        return android.database.DatabaseUtils.longForQuery(db,"SELECT revision FROM meta WHERE id=1",null);
    }
    // An imported folder can exceed the CursorWindow row limit. Read UTF-8
    // bytes in bounded chunks and decode only after reassembling the value.
    private String text(SQLiteDatabase db,String column,String source,String[] args){
        final int chunk=512*1024;
        ByteArrayOutputStream bytes=new ByteArrayOutputStream();
        for(int pos=1;;pos+=chunk){
            String sql="SELECT substr(CAST("+column+" AS BLOB),"+pos+","+chunk+") FROM "+source;
            try(Cursor c=db.rawQuery(sql,args)){
                if(!c.moveToFirst()||c.isNull(0))throw new SQLiteException("Incomplete folder");
                byte[] part=c.getBlob(0);
                bytes.write(part,0,part.length);
                if(part.length<chunk)return new String(bytes.toByteArray(),StandardCharsets.UTF_8);
            }
        }
    }
    JSONObject read() throws Exception {
        SQLiteDatabase db=getReadableDatabase();
        JSONArray order=new JSONArray(text(db,"ordering","meta WHERE id=1",null));
        JSONArray result=new JSONArray();
        for(int i=0;i<order.length();i++){
            String value=text(db,"data","folders WHERE id=?",new String[]{order.getString(i)});
            result.put(new JSONObject(value));
        }
        return new JSONObject().put("format",1).put("revision",version(db)).put("folders",result);
    }
    long write(JSONObject d) throws Exception {
        SQLiteDatabase db=getWritableDatabase();
        db.beginTransaction();
        try{
            long rev=version(db);
            if(rev!=d.getLong("revision"))throw new Exception("CONFLICT");
            if(d.getBoolean("all")) db.delete("folders",null,null);
            JSONArray rows=d.getJSONArray("changes"), order=d.getJSONArray("order");
            for(int i=0;i<rows.length();i++){
                JSONObject f=rows.getJSONObject(i);
                ContentValues v=new ContentValues();v.put("id",f.getString("id"));v.put("data",f.toString());
                if(db.insertWithOnConflict("folders",null,v,SQLiteDatabase.CONFLICT_REPLACE)<0)throw new SQLiteException("Write failed");
            }
            if(android.database.DatabaseUtils.queryNumEntries(db,"folders")!=order.length())throw new SQLiteException("Folder count");
            db.execSQL("UPDATE meta SET revision=?,ordering=? WHERE id=1",new Object[]{rev+1,order.toString()});
            db.setTransactionSuccessful();
            return rev+1;
        }finally{db.endTransaction();}
    }
}
