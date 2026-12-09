package es.armamuebles.nucleo;

import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.os.Build;

import androidx.core.graphics.PathParser;

import org.json.JSONObject;

/**
 * Dibuja los widgets de Núcleo con el mismo diseño que la app (fondo negro con franjas suaves, tarjetas de color).
 * Las medidas van en dp (u = píxeles por dp) y el reparto vertical en % del alto,
 * igual que las zonas táctiles de los layouts (widget_*.xml).
 */
final class AuroraPintor {
    static final int BLANCO = 0xFFFFFFFF, MARINO = 0xFF14213D;
    static final int NEGRO1 = 0xFF3C3C43, NEGRO2 = 0xFF151517;
    static final int ORO1 = 0xFFFFBF52, ORO2 = 0xFFF99A06;
    static final int ARENA1 = 0xFFF8EFDD, ARENA2 = 0xFFE6D5B7;
    static final int CIELO1 = 0xFFE1F2FA, CIELO2 = 0xFF98D5EE;

    // Iconos (trazos de 24×24, estilo Lucide)
    static final String I_BELL = "M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0";
    static final String I_INBOX = "M22 12h-6l-2 3h-4l-2-3H2M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z";
    static final String I_CAL = "M6 4h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM16 2v4M8 2v4M3 10h18";
    static final String I_CHECK = "M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20zM9 12l2 2l4-4";
    static final String I_UP = "M7 17L17 7M7 7h10v10";
    static final String I_DOWN = "M7 7l10 10M17 7v10H7";
    static final String I_REFRESH = "M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5";
    static final String I_TRUCK = "M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2M15 18H9M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14M19 18a2 2 0 1 1-4 0a2 2 0 1 1 4 0M9 18a2 2 0 1 1-4 0a2 2 0 1 1 4 0";
    static final String I_MIC = "M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3zM19 10v2a7 7 0 0 1-14 0v-2M12 19v3";
    static final String I_GLOBE = "M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20zM2 12h20M12 2a15.3 15.3 0 0 1 4 10a15.3 15.3 0 0 1-4 10a15.3 15.3 0 0 1-4-10a15.3 15.3 0 0 1 4-10z";
    static final String I_WALLET = "M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4";
    static final String I_SPARK = "M12 3l1.9 5.8L20 10l-6.1 1.2L12 17l-1.9-5.8L4 10l6.1-1.2z";

    static final String I_SUBE = "M12 19V5M6 11l6-6l6 6";
    static final String I_BAJA = "M12 5v14M6 13l6 6l6-6";
    static final String I_ESCUDO = "M12 3l8 4v5c0 5-3.5 8-8 9c-4.5-1-8-4-8-9V7z";

    final Bitmap bmp;
    final Canvas c;
    final float W, H, u;

    // Datos reales del JSON
    final boolean sinClave, hayDinero, muestra;
    final String trabIng, trabGas, disponible, ahorro; // del trabajo este mes, lo que hay para gastar y lo guardado
    final String cuenta, falta, ingresos, gastos, balance, proximo;
    final int avisos, pendientes, hoy, propuestas;
    final Integer solicitudes, webbyClics, realizados;

    AuroraPintor(int wPx, int hPx, float u, JSONObject d, boolean sinClave, long at) {
        bmp = Bitmap.createBitmap(Math.max(1, wPx), Math.max(1, hPx), Bitmap.Config.ARGB_8888);
        c = new Canvas(bmp);
        W = wPx; H = hPx; this.u = u;
        this.sinClave = sinClave;
        JSONObject din = d.optJSONObject("dinero");
        hayDinero = din != null;
        muestra = d.optBoolean("muestra", false); // imagen del selector de widgets, sin cifras
        JSONObject tr = d.optJSONObject("trabajo");
        trabIng = NucleoWidget.eur(tr, "ingresos");
        trabGas = NucleoWidget.eur(tr, "gastos");
        disponible = NucleoWidget.eur(d, "disponible");
        ahorro = NucleoWidget.eur(d, "ahorro");
        String tot = NucleoWidget.eur(din, "total");
        falta = NucleoWidget.eur(din, "falta");
        double ing = din == null ? 0 : din.optDouble("ingresos", 0);
        double gas = din == null ? 0 : din.optDouble("gastos", 0);
        if (Double.isNaN(ing)) ing = 0;
        if (Double.isNaN(gas)) gas = 0;
        ingresos = din == null || din.isNull("ingresos") ? "—" : "+" + NucleoWidget.euros(ing);
        gastos = din == null || din.isNull("gastos") ? "—" : "−" + NucleoWidget.euros(Math.abs(gas));
        double bal = ing - Math.abs(gas);
        balance = din == null ? "—" : (bal >= 0 ? "+" : "−") + NucleoWidget.euros(Math.abs(bal));
        cuenta = tot;
        avisos = d.optInt("avisos", 0);
        solicitudes = d.has("solicitudes") && !d.isNull("solicitudes") ? d.optInt("solicitudes") : null;
        pendientes = d.optInt("pendientes", 0);
        hoy = d.optInt("trabajos_hoy", 0);
        // Trabajos terminados este mes; si no se sabe, «—» (antes ponía los que faltan por cerrar)
        realizados = d.has("realizados") && !d.isNull("realizados") ? Integer.valueOf(d.optInt("realizados")) : null;

        // 1) Próximo trabajo (día + hora + tipo + zona)
        String proxRaw = d.optString("proximo_trabajo", "").trim();
        if (proxRaw.isEmpty()) {
            JSONObject pc = d.optJSONObject("proximo");
            if (pc != null) {
                String pd = pc.optString("dia", "").trim();
                String ph = pc.optString("hora", "").trim();
                String pt = pc.optString("tipo", "").trim();
                String pz = pc.optString("zona", "").trim();
                StringBuilder sb = new StringBuilder();
                if (!pd.isEmpty()) sb.append(pd);
                if (!ph.isEmpty()) { if (sb.length() > 0) sb.append(" "); sb.append(ph); }
                if (!pt.isEmpty()) { if (sb.length() > 0) sb.append(" · "); sb.append(pt); }
                if (!pz.isEmpty()) { if (sb.length() > 0) sb.append(" · "); sb.append(pz); }
                proxRaw = sb.toString();
            }
        }
        proximo = !proxRaw.isEmpty() ? proxRaw : (hoy > 0 ? hoy + (hoy == 1 ? " trabajo hoy" : " trabajos hoy") : pendientes > 0 ? pendientes + (pendientes == 1 ? " trabajo por hacer" : " trabajos por hacer") : "Sin trabajos próximos");

        // 3) Propuestas de Agentes esperando tu «sí»
        propuestas = d.has("propuestas") && !d.isNull("propuestas") ? d.optInt("propuestas", 0)
                : (d.has("propuestas_pendientes") && !d.isNull("propuestas_pendientes") ? d.optInt("propuestas_pendientes", 0)
                : (d.has("oportunidades") && !d.isNull("oportunidades") ? d.optInt("oportunidades", 0) : -1));

        // 5) Pulso rápido de Webs (Webby — clics de ayer / último día disponible)
        JSONObject wb = d.optJSONObject("webby");
        if (d.has("webby_clics") && !d.isNull("webby_clics")) webbyClics = d.optInt("webby_clics");
        else if (d.has("clics_ayer") && !d.isNull("clics_ayer")) webbyClics = d.optInt("clics_ayer");
        else if (wb != null && wb.has("clics_ayer") && !wb.isNull("clics_ayer")) webbyClics = wb.optInt("clics_ayer");
        else webbyClics = null;
    }

    // =================== Los tres tamaños (mismo diseño que la app, 8-12-2026) ===================

    /** Grande. Reparto vertical: 4.5 / 12 / 2.5 / 20 / 3 / 16 / 3 / 19 / 3 / 14 / 3 = 100 (igual que widget_grande.xml). */
    Bitmap grande() {
        fondo();
        float px = 14 * u, g = 8 * u, y = H * .045f, a = W - 2 * px;
        cabecera(new RectF(px, y, W - px, y + H * .12f), true);
        y += H * .145f;
        total(new RectF(px, y, W - px, y + H * .20f), 42);
        y += H * .23f;
        float w2 = (a - g) / 2;
        movimiento(new RectF(px, y, px + w2, y + H * .16f), true);
        movimiento(new RectF(px + w2 + g, y, W - px, y + H * .16f), false);
        y += H * .19f;
        float w4 = (a - 3 * g) / 4, h4 = H * .19f;
        String[] n = { num(pendientes), num(realizados), num(solicitudes), num(webbyClics) };
        String[] l = { "Por hacer", "Terminados", "Solicitudes", "Clics webs" };
        int[][] col = { { NEGRO1, 0xFF2B2B30, BLANCO }, { ORO1, ORO2, MARINO }, { ARENA1, ARENA2, MARINO }, { CIELO1, CIELO2, MARINO } };
        for (int i = 0; i < 4; i++) {
            float x = px + i * (w4 + g);
            cifra(new RectF(x, y, x + w4, y + h4), n[i], l[i], col[i]);
        }
        y += H * .22f;
        trabajo(new RectF(px, y, W - px, y + H * .14f), false);
        return bmp;
    }

    /** Mediano: cuatro cuadros en fila y el próximo trabajo. Reparto: 6 / 16 / 4 / 43 / 4 / 22 / 5 = 100 (igual que widget_mediano.xml). */
    Bitmap mediano() {
        fondo();
        float px = 14 * u, g = 6 * u, y = H * .06f, w4 = (W - 2 * px - 3 * g) / 4;
        cabecera(new RectF(px, y, W - px, y + H * .16f), true);
        y += H * .20f;
        String[] v = { trabIng, trabGas, disponible, ahorro }, l = { "Ingresos", "Gastos", "Disponible", "Ahorro" }, ic = { I_SUBE, I_BAJA, I_WALLET, I_ESCUDO };
        int[][] col = { { 0xFF22A84C, 0xFF0F672D }, { 0xFFE8501A, 0xFFB5360B }, { 0xFF1A8CC0, 0xFF0A4B6B }, { 0xFF4A5FA8, 0xFF1D2D5C } };
        for (int i = 0; i < 4; i++) {
            float x = px + i * (w4 + g);
            cuadro(new RectF(x, y, x + w4, y + H * .43f), ic[i], muestra ? "••• €" : v[i], l[i], col[i]);
        }
        y += H * .47f;
        trabajo(new RectF(px, y, W - px, y + H * .22f), true);
        return bmp;
    }

    /** Pequeño. Reparto: 6 / 14 / 4 / 26 / 4 / 22 / 4 / 16 / 4 = 100 (igual que widget_pequeno.xml). */
    Bitmap pequeno() {
        fondo();
        float px = 12 * u, g = 8 * u, y = H * .06f, w2 = (W - 2 * px - g) / 2;
        cabecera(new RectF(px, y, W - px, y + H * .14f), false);
        y += H * .18f;
        total(new RectF(px, y, W - px, y + H * .26f), 32);
        y += H * .30f;
        cifra(new RectF(px, y, px + w2, y + H * .22f), num(pendientes), "Por hacer", new int[]{ ORO1, ORO2, MARINO });
        cifra(new RectF(px + w2 + g, y, W - px, y + H * .22f), num(realizados), "Terminados", new int[]{ ARENA1, ARENA2, MARINO });
        y += H * .26f;
        botonNova(new RectF(px, y, W - px, y + H * .16f));
        return bmp;
    }

    // =================== Piezas ===================

    private String num(Integer v) { return muestra ? "•" : v == null ? "—" : String.valueOf(v); }

    private void fondo() {
        RectF r = new RectF(0, 0, W, H);
        Path borde = new Path();
        borde.addRoundRect(r, 28 * u, 28 * u, Path.Direction.CW);
        Paint b = aa();
        b.setShader(new LinearGradient(W * .4f, 0, W * .6f, H, new int[]{ 0xFF2C2C31, 0xFF1D1D20, 0xFF151517, 0xFF0E0E10 }, new float[]{ 0, .32f, .7f, 1 }, Shader.TileMode.CLAMP));
        c.drawPath(borde, b);
        // franjas que se apagan, como el fondo de la app
        c.save();
        c.clipPath(borde);
        c.rotate(30, W / 2, H / 2);
        float l = Math.max(W, H), an = l * .26f;
        franja(new RectF(W * .28f, -an * .55f, W * .28f + l * .85f, an * .45f), true);
        franja(new RectF(-W * .1f, H * .52f, -W * .1f + l * .8f, H * .52f + an), false);
        c.restore();
    }

    private void franja(RectF r, boolean aDerecha) {
        Paint p = aa();
        int col = 0x14FFFFFF, nada = 0x00FFFFFF;
        p.setShader(new LinearGradient(r.left, 0, r.right, 0, aDerecha ? nada : col, aDerecha ? col : nada, Shader.TileMode.CLAMP));
        c.drawRoundRect(r, r.height() * .3f, r.height() * .3f, p);
    }

    private void pieza(RectF r, int de, int a) {
        Paint p = aa();
        p.setShader(new LinearGradient(r.left, r.top, r.right, r.bottom, de, a, Shader.TileMode.CLAMP));
        float rad = Math.min(18 * u, r.height() * .36f);
        c.drawRoundRect(r, rad, rad, p);
    }

    /** Logo y nombre a la izquierda; propuestas, avisos y Nova a la derecha. */
    private void cabecera(RectF r, boolean ancha) {
        float h = r.height(), cy = r.centerY(), lg = Math.min(32 * u, h);
        RectF l = new RectF(r.left, cy - lg / 2, r.left + lg, cy + lg / 2);
        Paint f = aa();
        f.setShader(new LinearGradient(l.left, l.top, l.right, l.bottom, 0xFFFF7F32, 0xFFF0500F, Shader.TileMode.CLAMP));
        c.drawRoundRect(l, lg * .34f, lg * .34f, f);
        Paint o = aa();
        o.setStyle(Paint.Style.STROKE);
        o.setStrokeWidth(lg * .075f);
        o.setColor(BLANCO);
        c.drawCircle(l.centerX(), cy, lg * .25f, o);
        Paint pt = aa();
        pt.setColor(BLANCO);
        c.drawCircle(l.centerX(), cy, lg * .1f, pt);

        float der = r.right;
        if (ancha) {
            float nw = Math.min(62 * u, h * 1.9f), nh = Math.min(34 * u, h);
            RectF nv = new RectF(der - nw, cy - nh / 2, der, cy + nh / 2);
            Paint n = aa();
            n.setShader(new LinearGradient(nv.left, nv.top, nv.right, nv.bottom, 0xFFFF7F32, 0xFFF0600F, Shader.TileMode.CLAMP));
            c.drawRoundRect(nv, nh / 2, nh / 2, n);
            onda(nv.centerX(), cy, nh * .5f, BLANCO);
            der = nv.left - 6 * u;
            der = chip(der, cy, Math.min(30 * u, h), I_BELL, muestra ? "•" : String.valueOf(avisos), avisos > 0) - 6 * u;
            if (propuestas > 0) der = chip(der, cy, Math.min(30 * u, h), I_SPARK, propuestas + (propuestas == 1 ? " espera tu sí" : " esperan tu sí"), true) - 6 * u;
        } else {
            der = chip(der, cy, Math.min(28 * u, h), I_BELL, muestra ? "•" : String.valueOf(avisos), avisos > 0) - 6 * u;
        }
        float tx = l.right + 8 * u;
        Paint t = texto(Math.min(17, h / u * .56f), BLANCO, 2);
        String titulo = sinClave ? "Abre Núcleo" : "Núcleo";
        if (t.measureText(titulo) > der - tx && !sinClave) return; // no cabe: se queda solo el logo
        ajustar(t, titulo, der - tx);
        dibujarCentro(titulo, tx, cy, t);
    }

    private float chip(float xDer, float cy, float h, String ico, String txt, boolean vivo) {
        Paint t = texto(12.5f, vivo ? MARINO : BLANCO, 2);
        float iw = h * .48f, pad = h * .34f, w = pad * 2 + iw + 4 * u + t.measureText(txt);
        RectF r = new RectF(xDer - w, cy - h / 2, xDer, cy + h / 2);
        Paint f = aa();
        f.setColor(vivo ? 0xFFFCA311 : 0x2EFFFFFF);
        c.drawRoundRect(r, h / 2, h / 2, f);
        icono(ico, r.left + pad + iw / 2, cy, iw, vivo ? MARINO : BLANCO, 2.2f);
        dibujarCentro(txt, r.left + pad + iw + 4 * u, cy, t);
        return r.left;
    }

    /** Lo que tienes en total, directamente sobre el fondo, y lo que falta por pagar debajo. */
    private void total(RectF r, float max) {
        String v = muestra ? "•••• €" : cuenta;
        boolean hayFalta = !muestra && !"—".equals(falta);
        String f = hayFalta ? "Falta por pagar " + falta : "";
        Paint l = texto(Math.min(13.5f, Math.max(12, r.height() / u * .2f)), 0xF2FFFFFF, 1), s = new Paint(l);
        s.setTypeface(fuente(500));
        ajustar(l, "Tienes en total", r.width());
        if (hayFalta) ajustar(s, f, r.width());
        boolean cabe = hayFalta && r.height() >= 52 * u;
        float sep = Math.min(9 * u, r.height() * .11f), hueco = r.height() - alto(l) - sep - (cabe ? alto(s) + sep : 0);
        Paint n = numero(Math.min(max, hueco / u / .74f), BLANCO);
        boolean eu = v.endsWith(" €");
        String ent = eu ? v.substring(0, v.length() - 2) : v;
        Paint e = new Paint(n);
        e.setTextSize(n.getTextSize() * .58f);
        float w = n.measureText(ent) + (eu ? e.measureText(" €") : 0);
        if (w > r.width()) { float k = r.width() / w; n.setTextSize(n.getTextSize() * k); e.setTextSize(e.getTextSize() * k); }
        float bloque = alto(l) + sep + alto(n) + (cabe ? sep + alto(s) : 0), y = r.centerY() - bloque / 2;
        dibujarArriba("Tienes en total", r.left, y, l);
        y += alto(l) + sep + alto(n);
        dibujarBase(ent, r.left, y, n);
        if (eu) dibujarBase(" €", r.left + n.measureText(ent), y, e);
        if (cabe) dibujarArriba(f, r.left, y + sep, s);
    }

    private void movimiento(RectF r, boolean entra) {
        int tinta = BLANCO; // verde lo que entra, rojo lo que sale
        pieza(r, entra ? 0xFF1E9A45 : 0xFFDD4510, entra ? 0xFF0F672D : 0xFFB5360B);
        String v = muestra ? "•••• €" : (entra ? trabIng : trabGas), et = entra ? "Ingresos" : "Gastos";
        float pad = 13 * u, aw = r.width() - 2 * pad, h = r.height() / u;
        Paint l = texto(Math.min(13, h * .42f), tinta, 0), n = numero(Math.min(19, h * .56f), tinta);
        if (h >= 44) {
            ajustar(n, v, aw);
            float sep = 8 * u, y = r.centerY() - (alto(l) + sep + alto(n)) / 2;
            dibujarArriba(et, r.left + pad, y, l);
            dibujarArriba(v, r.left + pad, y + alto(l) + sep, n);
        } else {
            ajustar(n, v, aw - l.measureText(et) - 8 * u);
            n.setTextAlign(Paint.Align.RIGHT);
            dibujarCentro(et, r.left + pad, r.centerY(), l);
            dibujarCentro(v, r.right - pad, r.centerY(), n);
        }
    }

    /** Cuadro con su icono arriba, la cifra y el nombre debajo. */
    private void cuadro(RectF r, String ico, String v, String et, int[] col) {
        Paint f = aa();
        f.setShader(new LinearGradient(r.left, r.top, r.right, r.bottom, col[0], col[1], Shader.TileMode.CLAMP));
        float rad = Math.min(14 * u, r.width() * .22f);
        c.drawRoundRect(r, rad, rad, f);
        float h = r.height() / u, pad = Math.min(8 * u, r.width() * .12f), d = Math.min(24 * u, r.height() * .31f);
        Paint chip = aa();
        chip.setColor(0x33FFFFFF);
        RectF k = new RectF(r.left + pad, r.top + r.height() * .11f, r.left + pad + d, r.top + r.height() * .11f + d);
        c.drawRoundRect(k, d * .36f, d * .36f, chip);
        icono(ico, k.centerX(), k.centerY(), d * .62f, BLANCO, 2.4f);
        float maxW = r.width() - pad - 4 * u;
        Paint l = texto(Math.min(13, h * .16f), BLANCO, 0), n = numero(Math.min(20, h * .25f), BLANCO), e;
        ajustar(l, et, maxW);
        boolean eu = v.endsWith(" €");
        String ent = eu ? v.substring(0, v.length() - 2) : v;
        e = new Paint(n);
        e.setTextSize(n.getTextSize() * .7f);
        float w = n.measureText(ent) + (eu ? e.measureText(" €") : 0);
        if (w > maxW) { float q = maxW / w; n.setTextSize(n.getTextSize() * q); e.setTextSize(e.getTextSize() * q); }
        float base = r.bottom - r.height() * .13f, bn = base - alto(l) - r.height() * .1f;
        dibujarBase(et, r.left + pad, base, l);
        dibujarBase(ent, r.left + pad, bn, n);
        if (eu) dibujarBase(" €", r.left + pad + n.measureText(ent), bn, e);
    }

    private void cifra(RectF r, String v, String et, int[] col) {
        pieza(r, col[0], col[1]);
        float pad = 11 * u, aw = r.width() - 2 * pad, h = r.height() / u;
        Paint n = numero(Math.min(26, h * .46f), col[2]), l = texto(Math.min(12.5f, h * .25f), col[2], 1);
        ajustar(n, v, aw);
        ajustar(l, et, r.width() - 14 * u);
        float sep = 8 * u, y = r.centerY() - (alto(n) + sep + alto(l)) / 2, x = Math.min(r.left + pad, r.left + (r.width() - l.measureText(et)) / 2);
        dibujarArriba(v, x, y, n);
        dibujarArriba(et, x, y + alto(n) + sep, l);
    }

    /** Próximo trabajo en una tarjeta amarilla, como la campanita: qué es y, debajo, cuándo. */
    private void trabajo(RectF r, boolean conCuenta) {
        pieza(r, 0xFFFFBA45, 0xFFFCA311);
        float pad = 9 * u, d = Math.min(34 * u, r.height() - 12 * u);
        RectF ic = new RectF(r.left + pad, r.centerY() - d / 2, r.left + pad + d, r.centerY() + d / 2);
        Paint f = aa();
        f.setColor(NEGRO2);
        c.drawRoundRect(ic, d * .36f, d * .36f, f);
        icono(I_TRUCK, ic.centerX(), ic.centerY(), d * .54f, 0xFFFCA311, 2.1f);
        String[] t = proximo.split(" · ");
        String l1, l2;
        if (muestra) { l1 = "Próximo trabajo"; l2 = "Día y hora"; }
        else if (t.length >= 3) { StringBuilder sb = new StringBuilder(t[2]); for (int i = 3; i < t.length; i++) sb.append(" · ").append(t[i]); l1 = sb.toString(); l2 = t[0] + " · " + t[1]; }
        else { l1 = proximo; l2 = "Próximo trabajo"; }
        float x = ic.right + 10 * u, der = r.right - 13 * u;
        // cuántos quedan, en la segunda línea, para que arriba quepa la dirección
        if (conCuenta && t.length >= 3 && pendientes > 1 && !muestra) l2 += "  ·  " + pendientes + " por hacer";
        float h = r.height() / u;
        Paint a = texto(Math.min(14.5f, h * .37f), NEGRO2, 2), b = texto(Math.min(13f, h * .33f), 0xFF40290A, 0);
        float sep = Math.min(7 * u, r.height() * .16f), y = r.centerY() - (alto(a) + sep + alto(b)) / 2;
        dibujarArriba(recorta(l1, a, der - x), x, y, a);
        dibujarArriba(recorta(l2, b, der - x), x, y + alto(a) + sep, b);
    }

    private void botonNova(RectF r) {
        Paint p = aa();
        p.setShader(new LinearGradient(r.left, r.top, r.right, r.bottom, 0xFFFF7F32, 0xFFF0600F, Shader.TileMode.CLAMP));
        c.drawRoundRect(r, r.height() / 2, r.height() / 2, p);
        Paint t = texto(Math.min(14, r.height() / u * .44f), BLANCO, 2);
        float oh = r.height() * .48f, ow = oh * 1.15f, w = ow + 9 * u + t.measureText("Nova"), x = r.centerX() - w / 2;
        onda(x + ow / 2, r.centerY(), oh, BLANCO);
        dibujarCentro("Nova", x + ow + 9 * u, r.centerY(), t);
    }

    /** Las cinco barras de voz de Nova. */
    private void onda(float cx, float cy, float h, int color) {
        float[] k = { .45f, 1f, .65f, .9f, .4f };
        float an = h * .14f, paso = h * .25f;
        Paint p = aa();
        p.setColor(color);
        for (int i = 0; i < 5; i++) {
            float x = cx + (i - 2) * paso, m = h * k[i] / 2;
            c.drawRoundRect(new RectF(x - an / 2, cy - m, x + an / 2, cy + m), an / 2, an / 2, p);
        }
    }

    private static String recorta(String s, Paint p, float maxW) {
        if (p.measureText(s) <= maxW) return s;
        int n = s.length();
        while (n > 1 && p.measureText(s.substring(0, n).trim() + "…") > maxW) n--;
        return s.substring(0, n).trim() + "…";
    }

    // =================== Utilidades de dibujo ===================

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

    private static Paint aa() { return new Paint(Paint.ANTI_ALIAS_FLAG | Paint.DITHER_FLAG); }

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

    private static float alto(Paint p) { return p.getTextSize() * .72f; }

    private void dibujarArriba(String s, float x, float y, Paint p) { c.drawText(s, x, y + alto(p), p); }

    private void dibujarCentro(String s, float x, float cy, Paint p) { c.drawText(s, x, cy + alto(p) / 2, p); }

    private void dibujarBase(String s, float x, float base, Paint p) { c.drawText(s, x, base, p); }
}
