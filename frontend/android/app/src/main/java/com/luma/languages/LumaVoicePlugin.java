package com.luma.languages;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.speech.RecognizerIntent;
import android.speech.tts.TextToSpeech;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.Locale;

@CapacitorPlugin(name="LumaVoice")
public class LumaVoicePlugin extends Plugin {
    private TextToSpeech tts;
    private volatile boolean ready;
    private boolean listening;
    @Override public void load() {
        getActivity().runOnUiThread(() -> tts = new TextToSpeech(getContext(), status -> ready=status==TextToSpeech.SUCCESS));
    }
    @PluginMethod public void speak(PluginCall call) {
        String text=call.getString("text", "");
        if(text.isBlank()||text.length()>2000) {call.reject("Please choose a short phrase to play.");return;}
        getActivity().runOnUiThread(() -> {
            if(!ready||tts==null) {call.reject("Your device’s speech voice is not ready. Please try again or install a text-to-speech voice.");return;}
            int language=tts.setLanguage(Locale.forLanguageTag(call.getString("locale","en-GB")));
            if(language<0) {call.reject("Install a text-to-speech voice for this language in Android settings.");return;}
            tts.setSpeechRate(.85f);
            if(tts.speak(text,TextToSpeech.QUEUE_FLUSH,null,"luma-phrase")==TextToSpeech.ERROR)call.reject("Audio playback is unavailable. You can still practise with the text.");else call.resolve();
        });
    }
    @PluginMethod public void listen(PluginCall call) {
        if(listening) {call.reject("Voice input is already active.");return;}
        Intent intent=new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE,call.getString("locale","en-GB"));
        intent.putExtra(RecognizerIntent.EXTRA_PROMPT,"Speak your reply");
        intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS,1);
        try {listening=true;startActivityForResult(call,intent,"speechResult");}
        catch(ActivityNotFoundException e) {listening=false;call.reject("No speech recognition service is installed. You can type your reply instead.");}
    }
    @ActivityCallback private void speechResult(PluginCall call,ActivityResult result) {
        listening=false;if(call==null)return;
        Intent data=result.getData();
        ArrayList<String> matches=data==null?null:data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
        if(result.getResultCode()!=Activity.RESULT_OK||matches==null||matches.isEmpty()) {call.reject("No speech captured. Please try again or type your reply.");return;}
        JSObject response=new JSObject();response.put("text",matches.get(0));call.resolve(response);
    }
    @Override protected void handleOnDestroy() {if(tts!=null){tts.stop();tts.shutdown();}ready=false;}
}
