package es.armamuebles.nucleo;

import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.os.Build;

import androidx.core.graphics.PathParser;

import org.json.JSONObject;

import java.util.Calendar;
import java.util.Random;
import java.util.TimeZone;

/**
 * Dibuja los widgets de Núcleo con la dirección «Aurora» (cristal oscuro con luces).
 * Todo se pinta en una imagen: degradados, brillos, sombras, anillo y grano.
 * Las medidas van en dp (u = píxeles por dp) y el reparto vertical en % del alto,
 * igual que las zonas táctiles de los layouts (widget_*.xml).
 */
final class AuroraPintor {
    static final int EMBER = 0xFFFF5A2C, MINT = 0xFF3BE3A0, ROSE = 0xFFFF5C7A, VIOLET = 0xFF7B5CFF, CYAN = 0xFF38C8FF;
    static final int MINT_TXT = 0xFF7CF5C2, ROSE_TXT = 0xFFFF9BAF;
    static final int BLANCO = 0xFFFFFFFF, MUT = 0x99FFFFFF, MUT2 = 0x80FFFFFF;

    // Iconos (trazos de 24×24, estilo Lucide)
    static final String I_BELL = "M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0";
    static final String I_INBOX = "M22 12h-6l-2 3h-4l-2-3H2M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z";
    static final String I_CAL = "M6 4h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM16 2v4M8 2v4M3 10h18";
    static final String I_CHECK = "M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20zM9 12l2 2l4-4";
    static final String I_UP = "M7 17L17 7M7 7h10v10";
    static final String I_DOWN = "M7 7l10 10M17 7v10H7";
    static final String I_REFRESH = "M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5";
    static final String I_TRUCK = "M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2M15 18H9M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14M19 18a2 2 0 1 1-4 0a2 2 0 1 1 4 0M9 18a2 2 0 1 1-4 0a2 2 0 1 1 4 0";

    static final String[] MESES = { "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre" };

    final Bitmap bmp;
    final Canvas c;
    final float W, H, u;

    // Datos ya preparados
    final boolean sinClave, hayDinero;
    final String total, falta, ingresos, gastos, balance, subtitulo;
    final float pct; // gastado / ingresado (0..1), -1 si no se sabe
    final int avisos, pendientes, hoy, porCerrar;
    final Integer solicitudes;
    final boolean fresco;

    AuroraPintor(int wPx, int hPx, float u, JSONObject d, boolean sinClave, long at) {
        bmp = Bitmap.createBitmap(Math.max(1, wPx), Math.max(1, hPx), Bitmap.Config.ARGB_8888);
        c = new Canvas(bmp);
        W = wPx; H = hPx; this.u = u;
        this.sinClave = sinClave;
        JSONObject din = d.optJSONObject("dinero");
        hayDinero = din != null;
        total = NucleoWidget.eur(din, "total");
        falta = NucleoWidget.eur(din, "falta");
        double ing = din == null ? 0 : din.optDouble("ingresos", 0), gas = din == null ? 0 : din.optDouble("gastos", 0);
        if (Double.isNaN(ing)) ing = 0;
        if (Double.isNaN(gas)) gas = 0;
        ingresos = din == null || din.isNull("ingresos") ? "—" : "+" + NucleoWidget.euros(ing);
        gastos = din == null || din.isNull("gastos") ? "—" : "−" + NucleoWidget.euros(Math.abs(gas));
        double bal = ing - Math.abs(gas);
        balance = din == null ? "—" : (bal >= 0 ? "+" : "−") + NucleoWidget.euros(Math.abs(bal));
        pct = din != null && ing > 0 ? (float) Math.min(1.0, Math.abs(gas) / ing) : -1f;
        avisos = d.optInt("avisos", 0);
        solicitudes = d.has("solicitudes") && !d.isNull("solicitudes") ? d.optInt("solicitudes") : null;
        pendientes = d.optInt("pendientes", 0);
        hoy = d.optInt("trabajos_hoy", 0);
        porCerrar = d.optInt("por_cerrar", 0);
        Calendar cal = Calendar.getInstance(TimeZone.getTimeZone("Europe/Madrid"));
        if (at > 0) cal.setTimeInMillis(at);
        String mes = MESES[cal.get(Calendar.MONTH)];
        subtitulo = sinClave ? "Abre Núcleo para activarlo" : at > 0 ? mes + " · " + NucleoWidget.hora(at) : mes;
        fresco = at > 0 && System.currentTimeMillis() - at < 2 * 3600_000L;
    }

    // =================== Los tres tamaños ===================

    /** Grande: cabecera · saldo con anillo · ingresos/gastos · 4 módulos de trabajo. Reparto 4/12/3/35/2.5/17/2.5/20/4. */
    Bitmap grande() {
        fondo();
        float px = 14 * u, y = H * .04f;
        float hh = H * .12f;
        cabecera(new RectF(px, y, W - px, y + hh), true, false);
        y += hh + H * .03f;
        float heroH = H * .35f;
        heroGrande(new RectF(px, y, W - px, y + heroH));
        y += heroH + H * .025f;
        float mh = H * .17f, gap = 8 * u, cw = (W - 2 * px - gap) / 2;
        movimiento(new RectF(px, y, px + cw, y + mh), true, "Ingresos del mes");
        movimiento(new RectF(px + cw + gap, y, W - px, y + mh), false, "Gastos del mes");
        y += mh + H * .025f;
        float oh = H * .20f, og = 7 * u, ow = (W - 2 * px - 3 * og) / 4;
        String hoySub = pendientes > 0 ? pendientes + (pendientes == 1 ? " pendiente" : " pendientes") : "libre";
        modulo(new RectF(px, y, px + ow, y + oh), I_BELL, 0xFFFF9A6C, EMBER, String.valueOf(avisos), "Avisos", avisos > 0 ? "sin ver" : "nada nuevo", avisos > 0);
        modulo(new RectF(px + (ow + og), y, px + 2 * ow + og, y + oh), I_INBOX, 0xFF7FDCFF, 0xFF2A9BE0,
                solicitudes == null ? "—" : String.valueOf(solicitudes), "Solicitudes",
                solicitudes == null ? "sin dato" : solicitudes > 0 ? "sin revisar" : "ninguna", solicitudes != null && solicitudes > 0);
        modulo(new RectF(px + 2 * (ow + og), y, px + 3 * ow + 2 * og, y + oh), I_CAL, 0xFF6CF2BE, 0xFF13A86B, String.valueOf(hoy), "Hoy", hoySub, false);
        modulo(new RectF(px + 3 * (ow + og), y, W - px, y + oh), I_CHECK, 0xFFFFD596, 0xFFF2A23A, String.valueOf(porCerrar), "Por cerrar",
                porCerrar > 0 ? "toca cerrarlos" : "al día", porCerrar > 0);
        grano();
        return bmp;
    }

    /** Mediano: cabecera con chips · saldo + ingresos/gastos · pie · barra. Reparto 5/16/4/53/3.5/7/2.5/5/4. */
    Bitmap mediano() {
        fondo();
        float px = 14 * u, y = H * .05f;
        float hh = H * .16f;
        cabecera(new RectF(px, y, W - px, y + hh), false, true);
        y += hh + H * .04f;
        float bh = H * .53f, gap = 8 * u;
        float hw = (W - 2 * px - gap) * .56f;
        heroCompacto(new RectF(px, y, px + hw, y + bh), true);
        float rx = px + hw + gap, rh = (bh - gap) / 2;
        movimiento(new RectF(rx, y, W - px, y + rh), true, "Ingresos");
        movimiento(new RectF(rx, y + rh + gap, W - px, y + bh), false, "Gastos");
        y += bh + H * .035f;
        float fh = H * .07f;
        pie(new RectF(px + 2 * u, y, W - px - 2 * u, y + fh));
        y += fh + H * .025f;
        float barH = Math.min(H * .05f, 8 * u);
        barra(new RectF(px, y, W - px, y + barH));
        grano();
        return bmp;
    }

    /** Pequeño: cabecera · saldo · ingresos/gastos. Reparto 6/16/4/52/4/14/4. */
    Bitmap pequeno() {
        fondo();
        float px = 12 * u, y = H * .06f;
        float hh = H * .16f;
        cabecera(new RectF(px, y, W - px, y + hh), false, false);
        y += hh + H * .04f;
        float bh = H * .52f;
        heroCompacto(new RectF(px, y, W - px, y + bh), false);
        y += bh + H * .04f;
        float rh = H * .14f, gap = 6 * u, cw = (W - 2 * px - gap) / 2;
        pastilla(new RectF(px, y, px + cw, y + rh), true);
        pastilla(new RectF(px + cw + gap, y, W - px, y + rh), false);
        grano();
        return bmp;
    }

    // =================== Piezas ===================

    private void fondo() {
        RectF r = new RectF(0, 0, W, H);
        float rad = 26 * u;
        Paint base = aa();
        base.setShader(new LinearGradient(0, 0, 0, H, 0xF5161830, 0xF80A0B14, Shader.TileMode.CLAMP));
        c.drawRoundRect(r, rad, rad, base);
        c.save();
        Path clip = new Path();
        clip.addRoundRect(r, rad, rad, Path.Direction.CW);
        c.clipPath(clip);
        float m = Math.max(W, H);
        brillo(0, H * .08f, m * .7f, 0x997B5CFF);
        brillo(W, H * .38f, m * .62f, 0x80FF5A2C);
        brillo(W * .28f, H, m * .62f, 0x5C38C8FF);
        c.restore();
        Paint st = aa();
        st.setStyle(Paint.Style.STROKE);
        st.setStrokeWidth(1.2f * u);
        st.setShader(new LinearGradient(0, 0, 0, H, 0x66FFFFFF, 0x0FFFFFFF, Shader.TileMode.CLAMP));
        RectF b = new RectF(r);
        b.inset(.6f * u, .6f * u);
        c.drawRoundRect(b, rad, rad, st);
    }

    private void grano() {
        Paint p = new Paint();
        Random rnd = new Random(7);
        int n = (int) (W * H / (26 * u * u));
        float s = Math.max(1f, u * .7f);
        for (int i = 0; i < n; i++) {
            p.setColor(rnd.nextBoolean() ? 0x0CFFFFFF : 0x0A000000);
            float x = rnd.nextFloat() * W, y = rnd.nextFloat() * H;
            c.drawRect(x, y, x + s, y + s, p);
        }
    }

    private void cabecera(RectF r, boolean refresco, boolean chips) {
        float h = r.height();
        float logo = Math.min(30 * u, h * .92f);
        float ly = r.centerY() - logo / 2;
        logo(new RectF(r.left, ly, r.left + logo, ly + logo));
        float tx = r.left + logo + 10 * u;
        boolean conSub = !chips && h >= 30 * u && W > 200 * u;
        Paint t = texto(Math.min(15, h / u * .48f), BLANCO, 1);
        if (conSub) {
            Paint s = texto(10.5f, MUT2, 0);
            float bloque = alto(t) + 3 * u + alto(s);
            float top = r.centerY() - bloque / 2;
            dibujarArriba("Núcleo", tx, top, t);
            float sy = top + alto(t) + 3 * u;
            Paint dot = aa();
            dot.setColor(sinClave ? 0xFFF2A23A : fresco ? MINT : 0xFFF2A23A);
            dot.setShadowLayer(4 * u, 0, 0, dot.getColor());
            float dr = 3 * u;
            c.drawCircle(tx + dr, sy + alto(s) / 2, dr, dot);
            float maxW = r.right - (refresco ? 40 * u : 0) - (tx + 2 * dr + 5 * u);
            ajustar(s, subtitulo, maxW);
            dibujarArriba(subtitulo, tx + 2 * dr + 5 * u, sy, s);
        } else {
            dibujarCentro("Núcleo", tx, r.centerY(), t);
        }
        if (refresco) {
            float d = Math.min(28 * u, h * .85f);
            RectF p = new RectF(r.right - d, r.centerY() - d / 2, r.right, r.centerY() + d / 2);
            pildora(p, 0x1FFFFFFF, 0x0DFFFFFF, false);
            icono(I_REFRESH, p.centerX(), p.centerY(), d * .46f, BLANCO, 2f);
        }
        if (chips) {
            float ch = Math.min(26 * u, h * .86f);
            float x = r.right;
            String pend = String.valueOf(pendientes);
            x = chip(x, r.centerY(), ch, I_TRUCK, pend, false, false);
            x = chip(x - 6 * u, r.centerY(), ch, I_INBOX, solicitudes == null ? "—" : String.valueOf(solicitudes), solicitudes == null, false);
            chip(x - 6 * u, r.centerY(), ch, I_BELL, String.valueOf(avisos), false, avisos > 0);
        } else if (!refresco) {
            // pequeño: solo avisos
            float ch = Math.min(26 * u, h * .86f);
            chip(r.right, r.centerY(), ch, I_BELL, String.valueOf(avisos), false, avisos > 0);
        }
    }

    /** Chip alineado a la derecha en xDer; devuelve su borde izquierdo. */
    private float chip(float xDer, float cy, float h, String icono, String txt, boolean apagado, boolean encendido) {
        Paint t = texto(12, apagado ? 0x73FFFFFF : BLANCO, 1);
        float iw = h * .48f, pad = h * .36f;
        float w = pad + iw + 5 * u + t.measureText(txt) + pad;
        RectF r = new RectF(xDer - w, cy - h / 2, xDer, cy + h / 2);
        if (encendido) pildora(r, 0x59FF5A2C, 0x2EFF5A2C, false);
        else pildora(r, 0x1FFFFFFF, 0x12FFFFFF, false);
        icono(icono, r.left + pad + iw / 2, cy, iw, apagado ? 0x73FFFFFF : BLANCO, 2f);
        dibujarCentro(txt, r.left + pad + iw + 5 * u, cy, t);
        if (encendido) {
            Paint p = aa();
            p.setColor(0xFF1A1626);
            c.drawCircle(r.right - 2 * u, r.top + 2 * u, 5.5f * u, p);
            p.setColor(EMBER);
            p.setShadowLayer(5 * u, 0, 0, EMBER);
            c.drawCircle(r.right - 2 * u, r.top + 2 * u, 4f * u, p);
        }
        return r.left;
    }

    private void logo(RectF r) {
        Paint sh = aa();
        sh.setColor(EMBER);
        sh.setShadowLayer(7 * u, 0, 3 * u, 0xB3FF5A2C);
        float rad = r.width() * .33f;
        c.drawRoundRect(r, rad, rad, sh);
        Paint p = aa();
        p.setShader(new RadialGradient(r.left + r.width() * .3f, r.top + r.height() * .2f, r.width() * 1.2f,
                new int[]{ 0xFFFFB088, EMBER, 0xFFC2361A }, new float[]{ 0, .45f, 1 }, Shader.TileMode.CLAMP));
        c.drawRoundRect(r, rad, rad, p);
        luzArriba(r, rad, 0x80FFFFFF);
        Paint t = texto(r.height() / u * .47f, BLANCO, 2);
        t.setTextAlign(Paint.Align.CENTER);
        dibujarCentro("N", r.centerX(), r.centerY(), t);
    }

    /** Bloque del saldo (ámbar con volumen) y anillo del % gastado. */
    private void heroGrande(RectF r) {
        float rad = 22 * u;
        bloqueAmbar(r, rad);
        float pad = 14 * u;
        float aro = Math.min(r.height() - 22 * u, 84 * u);
        boolean conAro = aro >= 46 * u && r.width() > 220 * u;
        Paint l = texto(10.5f, 0xCCFFFFFF, 1);
        l.setLetterSpacing(.08f);
        float top = r.top + Math.max(10 * u, r.height() * .11f);
        dibujarArriba("SALDO TOTAL", r.left + pad, top, l);
        float chipH = Math.min(22 * u, r.height() * .2f);
        float chipTop = r.bottom - Math.max(9 * u, r.height() * .1f) - chipH;
        float maxW = r.width() - 2 * pad - (conAro ? aro + 12 * u : 0);
        float hueco = chipTop - (top + alto(l)) - 8 * u;
        Paint n = numero(Math.min(42, hueco / u * .95f), BLANCO);
        n.setShadowLayer(10 * u, 0, 4 * u, 0x66780A00);
        ajustar(n, total, maxW);
        dibujarBase(total, r.left + pad, chipTop - 9 * u, n);
        float x = r.left + pad;
        x = chipHero(x, chipTop, chipH, "Falta ", falta, maxW);
        float resto = r.left + pad + maxW - (x + 6 * u);
        Paint prueba = texto(10.5f, BLANCO, 1);
        if (prueba.measureText("Balance " + balance) + 20 * u <= resto) chipHero(x + 6 * u, chipTop, chipH, "Balance ", balance, resto);
        if (conAro) anillo(r.right - pad - aro / 2, r.centerY(), aro);
    }

    private void heroCompacto(RectF r, boolean mediano) {
        float rad = (mediano ? 20 : 18) * u;
        bloqueAmbar(r, rad);
        float pad = (mediano ? 13 : 11) * u;
        Paint l = texto(mediano ? 10.5f : 9.5f, 0xCCFFFFFF, 1);
        l.setLetterSpacing(.08f);
        float top = r.top + Math.max(9 * u, r.height() * .1f);
        dibujarArriba("SALDO TOTAL", r.left + pad, top, l);
        float chipH = Math.min(22 * u, r.height() * .2f);
        float chipTop = r.bottom - pad * .85f - chipH;
        float hueco = chipTop - (top + alto(l)) - 6 * u;
        Paint n = numero(Math.min(mediano ? 32 : 28, hueco / u * .95f), BLANCO);
        n.setShadowLayer(8 * u, 0, 3 * u, 0x66780A00);
        ajustar(n, total, r.width() - 2 * pad);
        dibujarBase(total, r.left + pad, chipTop - 7 * u, n);
        chipHero(r.left + pad, chipTop, chipH, "Falta ", falta, r.width() - 2 * pad);
    }

    private void bloqueAmbar(RectF r, float rad) {
        Paint sh = aa();
        sh.setColor(0xFFB8301A);
        sh.setShadowLayer(14 * u, 0, 7 * u, 0x99FF5A2C);
        RectF s = new RectF(r);
        s.inset(4 * u, 2 * u);
        c.drawRoundRect(s, rad, rad, sh);
        Paint p = aa();
        p.setShader(new RadialGradient(r.left, r.top, Math.max(r.width(), r.height()) * 1.25f,
                new int[]{ 0xFFFF8A55, EMBER, 0xFFB8301A }, new float[]{ 0, .4f, 1 }, Shader.TileMode.CLAMP));
        c.drawRoundRect(r, rad, rad, p);
        c.save();
        Path clip = new Path();
        clip.addRoundRect(r, rad, rad, Path.Direction.CW);
        c.clipPath(clip);
        // reflejo curvo arriba
        Paint sheen = aa();
        RectF ov = new RectF(r.left - r.width() * .2f, r.top - r.height() * .62f, r.right + r.width() * .2f, r.top + r.height() * .32f);
        sheen.setShader(new LinearGradient(0, ov.top, 0, ov.bottom, 0x00FFFFFF, 0x47FFFFFF, Shader.TileMode.CLAMP));
        c.save();
        c.rotate(-6, r.centerX(), r.top);
        c.drawOval(ov, sheen);
        c.restore();
        // sombra interior abajo
        Paint fondo = aa();
        fondo.setShader(new LinearGradient(0, r.bottom - r.height() * .35f, 0, r.bottom, 0x00780A00, 0x40780A00, Shader.TileMode.CLAMP));
        c.drawRect(r.left, r.bottom - r.height() * .35f, r.right, r.bottom, fondo);
        c.restore();
        luzArriba(r, rad, 0x8CFFFFFF);
    }

    private float chipHero(float x, float top, float h, String etq, String valor, float maxW) {
        Paint a = texto(10.5f, 0xE6FFFFFF, 1), b = texto(10.5f, BLANCO, 2);
        float pad = 9 * u;
        float w = pad + a.measureText(etq) + b.measureText(valor) + pad;
        if (w > maxW) { float k = maxW / w; a.setTextSize(a.getTextSize() * k); b.setTextSize(b.getTextSize() * k); w = maxW; }
        RectF r = new RectF(x, top, x + w, top + h);
        pildora(r, 0x38FFFFFF, 0x24FFFFFF, true);
        dibujarCentro(etq, x + pad, r.centerY(), a);
        dibujarCentro(valor, x + pad + a.measureText(etq), r.centerY(), b);
        return r.right;
    }

    private void anillo(float cx, float cy, float d) {
        float sw = Math.max(5 * u, d * .09f);
        RectF r = new RectF(cx - d / 2 + sw / 2, cy - d / 2 + sw / 2, cx + d / 2 - sw / 2, cy + d / 2 - sw / 2);
        Paint t = aa();
        t.setStyle(Paint.Style.STROKE);
        t.setStrokeWidth(sw);
        t.setColor(0x2EFFFFFF);
        c.drawOval(r, t);
        if (pct > 0) {
            Paint p = aa();
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(sw);
            p.setStrokeCap(Paint.Cap.ROUND);
            p.setColor(BLANCO);
            p.setShadowLayer(4 * u, 0, 2 * u, 0x66780A00);
            c.drawArc(r, -90, Math.max(2, pct * 360), false, p);
        }
        String v = pct < 0 ? "—" : Math.round(pct * 100) + "%";
        Paint n = numero(d / u * .22f, BLANCO);
        n.setTextAlign(Paint.Align.CENTER);
        Paint s = texto(d / u * .1f, 0xCCFFFFFF, 1);
        s.setTextAlign(Paint.Align.CENTER);
        s.setLetterSpacing(.06f);
        float sep = n.getTextSize() * .22f;
        float bloque = alto(n) + sep + alto(s);
        float top = cy - bloque / 2;
        dibujarArriba(v, cx, top, n);
        dibujarArriba("GASTADO", cx, top + alto(n) + sep, s);
    }

    /** Tarjeta de ingresos o gastos: cristal tintado, icono en relieve y cifra en su color. */
    private void movimiento(RectF r, boolean ingreso, String etiqueta) {
        float rad = 18 * u;
        int tono = ingreso ? MINT : ROSE;
        Paint f = aa();
        f.setShader(new LinearGradient(r.left, r.top, r.right, r.bottom, (tono & 0x00FFFFFF) | 0x40000000, (tono & 0x00FFFFFF) | 0x10000000, Shader.TileMode.CLAMP));
        c.drawRoundRect(r, rad, rad, f);
        c.save();
        Path clip = new Path();
        clip.addRoundRect(r, rad, rad, Path.Direction.CW);
        c.clipPath(clip);
        brillo(r.right - 8 * u, r.top + 4 * u, 52 * u, (tono & 0x00FFFFFF) | 0x73000000);
        c.restore();
        borde(r, rad, 0x38FFFFFF, 0x0AFFFFFF);

        float pad = 11 * u;
        float h = r.height();
        Paint l = texto(10.5f, 0xB3FFFFFF, 0);
        Paint n = numero(Math.min(21, (h - 2 * pad) / u * .6f), ingreso ? MINT_TXT : ROSE_TXT);
        float io = Math.min(22 * u, h * .42f);
        boolean apilado = h >= io + alto(n) + 2 * pad + 4 * u; // icono+etiqueta arriba, número abajo
        if (apilado) {
            float y0 = r.top + pad;
            iconoCaja(new RectF(r.left + pad, y0, r.left + pad + io, y0 + io), ingreso ? I_UP : I_DOWN, ingreso ? 0xFF5BF0B4 : 0xFFFF8AA0, ingreso ? 0xFF17B576 : 0xFFE0365A, tono);
            float lx = r.left + pad + io + 7 * u;
            ajustar(l, etiqueta, r.right - pad - lx);
            dibujarCentro(etiqueta, lx, y0 + io / 2, l);
            String v = ingreso ? ingresos : gastos;
            ajustar(n, v, r.width() - 2 * pad);
            dibujarBase(v, r.left + pad, r.bottom - pad, n);
        } else {
            io = Math.min(24 * u, h - 2 * pad);
            float iy = r.centerY() - io / 2;
            iconoCaja(new RectF(r.left + pad, iy, r.left + pad + io, iy + io), ingreso ? I_UP : I_DOWN, ingreso ? 0xFF5BF0B4 : 0xFFFF8AA0, ingreso ? 0xFF17B576 : 0xFFE0365A, tono);
            float lx = r.left + pad + io + 8 * u, mw = r.right - pad * .8f - lx;
            l.setTextSize(Math.min(l.getTextSize(), h * .2f));
            String v = ingreso ? ingresos : gastos;
            n.setTextSize(Math.min(n.getTextSize(), (h - 2 * pad * .7f - alto(l) - l.getTextSize() * .32f - 4 * u) / .72f));
            ajustar(l, etiqueta, mw);
            ajustar(n, v, mw);
            float sep = l.getTextSize() * .32f + 4 * u; // deja sitio a las letras con rabito (g, p)
            float bloque = alto(l) + sep + alto(n);
            float top = r.centerY() - bloque / 2;
            dibujarArriba(etiqueta, lx, top, l);
            dibujarArriba(v, lx, top + alto(l) + sep, n);
        }
    }

    private void pastilla(RectF r, boolean ingreso) {
        int tono = ingreso ? MINT : ROSE;
        float rad = Math.min(r.height() / 2, 14 * u);
        Paint f = aa();
        f.setShader(new LinearGradient(r.left, r.top, r.right, r.bottom, (tono & 0x00FFFFFF) | 0x47000000, (tono & 0x00FFFFFF) | 0x14000000, Shader.TileMode.CLAMP));
        c.drawRoundRect(r, rad, rad, f);
        borde(r, rad, 0x33FFFFFF, 0x0AFFFFFF);
        float io = r.height() * .55f, pad = 7 * u;
        iconoCaja(new RectF(r.left + pad, r.centerY() - io / 2, r.left + pad + io, r.centerY() + io / 2), ingreso ? I_UP : I_DOWN,
                ingreso ? 0xFF5BF0B4 : 0xFFFF8AA0, ingreso ? 0xFF17B576 : 0xFFE0365A, tono);
        String v = (ingreso ? ingresos : gastos);
        Paint n = numero(Math.min(13, r.height() / u * .45f), ingreso ? MINT_TXT : ROSE_TXT);
        float lx = r.left + pad + io + 5 * u;
        ajustar(n, v, r.right - 5 * u - lx);
        dibujarCentro(v, lx, r.centerY(), n);
    }

    /** Módulo de trabajo: icono en relieve, número grande, nombre y estado. */
    private void modulo(RectF r, String icono, int c1, int c2, String num, String etq, String estado, boolean punto) {
        float rad = 16 * u;
        Paint f = aa();
        f.setShader(new LinearGradient(r.left, r.top, r.left, r.bottom, 0x1AFFFFFF, 0x0DFFFFFF, Shader.TileMode.CLAMP));
        c.drawRoundRect(r, rad, rad, f);
        borde(r, rad, 0x2EFFFFFF, 0x08FFFFFF);
        float pad = Math.min(9 * u, r.width() * .12f);
        Paint lab = texto(10.5f, BLANCO, 1), est = texto(9.5f, MUT2, 0);
        ajustar(lab, etq, r.width() - 2 * pad);
        ajustar(est, estado, r.width() - 2 * pad);
        boolean conEstado = r.height() >= 62 * u;
        float io = Math.min(24 * u, r.height() * .34f);
        float abajo = alto(lab) + (conEstado ? alto(est) + 1 * u : 0);
        // fila de arriba: icono a la izquierda y número a la derecha
        RectF ic = new RectF(r.left + pad, r.top + pad, r.left + pad + io, r.top + pad + io);
        iconoCaja(ic, icono, c1, c2, c2);
        boolean vacio = "—".equals(num);
        Paint n = numero(Math.min(22, (r.height() - 2 * pad - abajo - 4 * u) / u * .85f), vacio ? 0x59FFFFFF : BLANCO);
        n.setTextAlign(Paint.Align.RIGHT);
        ajustar(n, num, r.width() - 2 * pad - io - 4 * u);
        float numBase = Math.max(r.top + pad + io / 2 + alto(n) / 2, r.top + pad + alto(n));
        dibujarBase(num, r.right - pad, numBase, n);
        float y = r.bottom - pad * .9f - abajo;
        dibujarArriba(etq, r.left + pad, y, lab);
        if (conEstado) dibujarArriba(estado, r.left + pad, y + alto(lab) + 1 * u, est);
        if (punto) {
            Paint p = aa();
            p.setColor(EMBER);
            p.setShadowLayer(5 * u, 0, 0, EMBER);
            c.drawCircle(ic.right + 1 * u, ic.top + 1 * u, 3.5f * u, p);
        }
    }

    private void pie(RectF r) {
        Paint a = texto(Math.min(11, r.height() / u * .85f), MUT, 0), b = texto(Math.min(11, r.height() / u * .85f), BLANCO, 2);
        float cy = r.centerY();
        if (sinClave) { dibujarCentro("Abre Núcleo para activarlo", r.left, cy, a); return; }
        String p1 = "Gastado ", v1 = pct < 0 ? "—" : Math.round(pct * 100) + " %", p2 = " de lo ingresado";
        String q1 = "Balance ";
        Paint bv = texto(Math.min(11, r.height() / u * .85f), MINT_TXT, 2);
        float der = a.measureText(q1) + bv.measureText(balance);
        float izq = a.measureText(p1) + b.measureText(v1) + a.measureText(p2);
        if (izq + der + 12 * u > r.width()) p2 = "";
        float x = r.left;
        dibujarCentro(p1, x, cy, a); x += a.measureText(p1);
        dibujarCentro(v1, x, cy, b); x += b.measureText(v1);
        if (!p2.isEmpty()) dibujarCentro(p2, x, cy, a);
        float xr = r.right - der;
        dibujarCentro(q1, xr, cy, a);
        dibujarCentro(balance, xr + a.measureText(q1), cy, bv);
    }

    private void barra(RectF r) {
        float rad = r.height() / 2;
        Paint t = aa();
        t.setColor(0x17FFFFFF);
        c.drawRoundRect(r, rad, rad, t);
        Paint in = aa();
        in.setShader(new LinearGradient(0, r.top, 0, r.bottom, 0x40000000, 0x00000000, Shader.TileMode.CLAMP));
        c.drawRoundRect(r, rad, rad, in);
        if (pct <= 0) return;
        float w = Math.max(r.height(), r.width() * pct);
        RectF f = new RectF(r.left, r.top, r.left + w, r.bottom);
        Paint p = aa();
        p.setShader(new LinearGradient(f.left, 0, f.right, 0, ROSE, 0xFFFF9A5C, Shader.TileMode.CLAMP));
        p.setShadowLayer(6 * u, 0, 0, 0xB3FF5C7A);
        c.drawRoundRect(f, rad, rad, p);
        float k = r.height() * .8f;
        Paint knob = aa();
        knob.setColor(0x80FF9A5C);
        c.drawCircle(f.right - rad, r.centerY(), k + 2 * u, knob);
        knob.setColor(BLANCO);
        knob.setShadowLayer(3 * u, 0, 1 * u, 0x66000000);
        c.drawCircle(f.right - rad, r.centerY(), k, knob);
    }

    // =================== Utilidades de dibujo ===================

    private void iconoCaja(RectF r, String icono, int c1, int c2, int sombra) {
        float rad = r.width() * .34f;
        Paint sh = aa();
        sh.setColor(c2);
        sh.setShadowLayer(5 * u, 0, 2.5f * u, (sombra & 0x00FFFFFF) | 0x99000000);
        c.drawRoundRect(r, rad, rad, sh);
        Paint p = aa();
        p.setShader(new LinearGradient(r.left, r.top, r.right, r.bottom, c1, c2, Shader.TileMode.CLAMP));
        c.drawRoundRect(r, rad, rad, p);
        luzArriba(r, rad, 0x80FFFFFF);
        icono(icono, r.centerX(), r.centerY(), r.width() * .54f, BLANCO, 2.4f);
    }

    private void icono(String datos, float cx, float cy, float tam, int color, float grosor24) {
        try {
            Path p = PathParser.createPathFromPathData(datos);
            Matrix m = new Matrix();
            float k = tam / 24f;
            m.setScale(k, k);
            m.postTranslate(cx - tam / 2, cy - tam / 2);
            p.transform(m);
            Paint s = aa();
            s.setStyle(Paint.Style.STROKE);
            s.setStrokeCap(Paint.Cap.ROUND);
            s.setStrokeJoin(Paint.Join.ROUND);
            s.setStrokeWidth(grosor24 * k);
            s.setColor(color);
            c.drawPath(p, s);
        } catch (Exception ignored) { }
    }

    private void pildora(RectF r, int arriba, int abajo, boolean luz) {
        float rad = r.height() / 2;
        Paint p = aa();
        p.setShader(new LinearGradient(0, r.top, 0, r.bottom, arriba, abajo, Shader.TileMode.CLAMP));
        c.drawRoundRect(r, rad, rad, p);
        borde(r, rad, luz ? 0x59FFFFFF : 0x33FFFFFF, 0x0AFFFFFF);
    }

    private void borde(RectF r, float rad, int arriba, int abajo) {
        Paint s = aa();
        s.setStyle(Paint.Style.STROKE);
        s.setStrokeWidth(Math.max(1f, .9f * u));
        s.setShader(new LinearGradient(0, r.top, 0, r.bottom, arriba, abajo, Shader.TileMode.CLAMP));
        RectF b = new RectF(r);
        b.inset(.45f * u, .45f * u);
        c.drawRoundRect(b, rad, rad, s);
    }

    private void luzArriba(RectF r, float rad, int color) {
        Paint s = aa();
        s.setStyle(Paint.Style.STROKE);
        s.setStrokeWidth(Math.max(1f, 1f * u));
        s.setShader(new LinearGradient(0, r.top, 0, r.top + r.height() * .5f, color, color & 0x00FFFFFF, Shader.TileMode.CLAMP));
        RectF b = new RectF(r);
        b.inset(.5f * u, .5f * u);
        c.drawRoundRect(b, rad, rad, s);
    }

    private void brillo(float cx, float cy, float radio, int color) {
        Paint p = aa();
        int medio = (color & 0x00FFFFFF) | (((color >>> 24) / 3) << 24);
        p.setShader(new RadialGradient(cx, cy, radio, new int[]{ color, medio, color & 0x00FFFFFF },
                new float[]{ 0, .45f, 1 }, Shader.TileMode.CLAMP));
        c.drawCircle(cx, cy, radio, p);
    }

    private static Paint aa() { return new Paint(Paint.ANTI_ALIAS_FLAG | Paint.DITHER_FLAG); }

    /** peso: 0 normal, 1 seminegrita, 2 negrita fuerte */
    private Paint texto(float dp, int color, int peso) {
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.SUBPIXEL_TEXT_FLAG);
        p.setTextSize(dp * u);
        p.setColor(color);
        p.setTypeface(fuente(peso == 0 ? 500 : peso == 1 ? 650 : 800));
        return p;
    }

    private Paint numero(float dp, int color) {
        Paint p = texto(dp, color, 2);
        p.setLetterSpacing(-.03f);
        p.setFontFeatureSettings("tnum");
        return p;
    }

    private static Typeface fuente(int peso) {
        if (Build.VERSION.SDK_INT >= 28) return Typeface.create(Typeface.SANS_SERIF, Math.min(900, Math.max(100, peso / 100 * 100)), false);
        return peso >= 600 ? Typeface.create("sans-serif", Typeface.BOLD) : Typeface.create("sans-serif-medium", Typeface.NORMAL);
    }

    private void ajustar(Paint p, String s, float maxW) {
        if (maxW <= 0) return;
        float w = p.measureText(s);
        if (w > maxW) p.setTextSize(p.getTextSize() * maxW / w);
    }

    /** Alto visual de las mayúsculas (lo que se ve de la línea). */
    private static float alto(Paint p) { return p.getTextSize() * .72f; }

    /** Dibuja con la parte de arriba de las mayúsculas en y. */
    private void dibujarArriba(String s, float x, float y, Paint p) { c.drawText(s, x, y + alto(p), p); }

    /** Dibuja centrado en vertical sobre cy. */
    private void dibujarCentro(String s, float x, float cy, Paint p) { c.drawText(s, x, cy + alto(p) / 2, p); }

    private void dibujarBase(String s, float x, float base, Paint p) { c.drawText(s, x, base, p); }

}
