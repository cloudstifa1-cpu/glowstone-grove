package com.ravens.glowstonegrove;
import android.app.Activity;import android.os.Bundle;import android.os.Build;import android.os.Vibrator;import android.os.VibrationEffect;
import android.graphics.Color;import android.webkit.WebView;import android.webkit.WebSettings;import android.webkit.JavascriptInterface;import android.webkit.ValueCallback;
public class MainActivity extends Activity {
  WebView w;
  @Override protected void onCreate(Bundle b){super.onCreate(b);
    getWindow().setStatusBarColor(Color.parseColor("#0B1026"));getWindow().setNavigationBarColor(Color.parseColor("#0B1026"));
    w=new WebView(this);w.setBackgroundColor(Color.parseColor("#0B1026"));
    WebSettings s=w.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(true);s.setMediaPlaybackRequiresUserGesture(false);
    w.addJavascriptInterface(new Bridge(),"Android");setContentView(w);w.loadUrl("file:///android_asset/index.html");}
  class Bridge{@JavascriptInterface public void vibrate(int ms){Vibrator v=(Vibrator)getSystemService(VIBRATOR_SERVICE);if(v==null)return;
    if(Build.VERSION.SDK_INT>=26)v.vibrate(VibrationEffect.createOneShot(ms,VibrationEffect.DEFAULT_AMPLITUDE));else v.vibrate(ms);}}
  class Back implements ValueCallback<String>{public void onReceiveValue(String r){if(!"true".equals(r))finish();}}
  @Override public void onBackPressed(){w.evaluateJavascript("window.handleBack?handleBack():false",new Back());}
  @Override protected void onPause(){super.onPause();w.evaluateJavascript("window.appPause&&appPause()",null);w.onPause();}
  @Override protected void onResume(){super.onResume();w.onResume();w.evaluateJavascript("window.appResume&&appResume()",null);}
}
