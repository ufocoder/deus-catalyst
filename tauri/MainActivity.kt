package io.github.ufocoder.deuscatalyst

import android.os.Bundle
import android.view.View
import android.webkit.WebView
import android.widget.FrameLayout
import androidx.activity.enableEdgeToEdge
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowCompat
import kotlin.math.roundToInt

class MainActivity : TauriActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        WindowCompat.getInsetsController(window, window.decorView).apply {
            isAppearanceLightStatusBars = false
            isAppearanceLightNavigationBars = false
        }
    }

    override fun setContentView(view: View?) {
        if (view !is WebView) {
            super.setContentView(view)
            return
        }
        // Keep the same WebView (and current turn) across rotations.
        val frame = object : FrameLayout(this) {
            override fun onMeasure(widthSpec: Int, heightSpec: Int) {
                val width = MeasureSpec.getSize(widthSpec)
                val height = MeasureSpec.getSize(heightSpec)
                setMeasuredDimension(width, height)
                val w = (width - paddingLeft - paddingRight).coerceAtLeast(1)
                val h = (height - paddingTop - paddingBottom).coerceAtLeast(1)
                // The two-column game needs room for the choices and resource bars.
                // Scale the view and its touch coordinates together, never the canvas alone.
                val density = resources.displayMetrics.density
                val scale = if (w > h) minOf(1f, w / (960 * density), h / (650 * density))
                            else minOf(1f, w / (360 * density), h / (844 * density))
                view.scaleX = scale
                view.scaleY = scale
                view.measure(
                    MeasureSpec.makeMeasureSpec((w / scale).roundToInt(), MeasureSpec.EXACTLY),
                    MeasureSpec.makeMeasureSpec((h / scale).roundToInt(), MeasureSpec.EXACTLY)
                )
            }
        }
        frame.setBackgroundColor(0xff030609.toInt())
        ViewCompat.setOnApplyWindowInsetsListener(frame) { container, insets ->
            val bars = insets.getInsetsIgnoringVisibility(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
            )
            container.setPadding(bars.left, bars.top, bars.right, bars.bottom)
            WindowInsetsCompat.CONSUMED
        }
        view.pivotX = 0f
        view.pivotY = 0f
        frame.addView(view)
        super.setContentView(frame)
    }
}
