package io.github.cveleyt.metrix

import android.os.Bundle
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

class PrivacyActivity : AppCompatActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val pad = (24 * resources.displayMetrics.density).toInt()
        val text = TextView(this)
        text.textSize = 17f
        text.text = "MetriX reads your steps and sleep from Health Connect to fill in your day.\n\n" +
            "It only reads. It never writes to Health Connect.\n\n" +
            "The daily totals are saved with the rest of your MetriX data, on this phone and in your own cloud account. " +
            "They are not shown to anyone else. If you ask for a coach note or targets, weekly averages can be sent to Google Gemini, after you agree.\n\n" +
            "You can turn this off any time in Health Connect."
        ViewCompat.setOnApplyWindowInsetsListener(text) { v, insets ->
            val b = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            v.setPadding(pad + b.left, pad + b.top, pad + b.right, pad + b.bottom)
            insets
        }
        setContentView(text)
    }
}
