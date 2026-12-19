package my.kai.mychecklist;

import android.content.Context;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.sqlite.*;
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
    JSONObject read() throws Exception {
        SQLiteDatabase db=getReadableDatabase();
        JSONArray order;
        try(Cursor c=db.rawQuery("SELECT ordering FROM meta WHERE id=1",null)){
            c.moveToFirst();order=new JSONArray(c.getString(0));
        }
        JSONArray result=new JSONArray();
        for(int i=0;i<order.length();i++){
            try(Cursor c=db.rawQuery("SELECT data FROM folders WHERE id=?",new String[]{order.getString(i)})){
                if(!c.moveToFirst()) throw new SQLiteException("Incomplete folder");
                result.put(new JSONObject(c.getString(0)));
            }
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
