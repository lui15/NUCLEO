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

import java.util.Calendar;
import java.util.TimeZone;

/**
 * Dibuja los widgets de Núcleo con estilo «Bento Oscuro» (#141517 fondo, #1D1F24 tarjetas, #FF5A2C protagonista).
 * Las medidas van en dp (u = píxeles por dp) y el reparto vertical en % del alto,
 * igual que las zonas táctiles de los layouts (widget_*.xml).
 */
final class AuroraPintor {
    static final int FONDO = 0xFF141517;
    static final int TARJETA = 0xFF1D1F24;
    static final int BORDE = 0x1AFFFFFF; // rgba(255,255,255,0.10)
    static final int EMBER = 0xFFFF5A2C;
    static final int EMBER_DARK = 0xFFE0451B;
    static final int MINT = 0xFF3BE3A0;
    static final int ROSE = 0xFFFF5C7A;
    static final int AMBER = 0xFFFFB347;
    static final int MINT_TXT = 0xFF7CF5C2;
    static final int ROSE_TXT = 0xFFFF9BAF;
    static final int BLANCO = 0xFFFFFFFF;
    static final int MUT = 0x99FFFFFF;
    static final int MUT2 = 0x80FFFFFF;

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

    static final String[] MESES = { "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre" };

    final Bitmap bmp;
    final Canvas c;
    final float W, H, u;

    // Datos reales del JSON
    final boolean sinClave, hayDinero;
    final String cuenta, falta, ingresos, gastos, balance, subtitulo, proximo;
    final String solicitudesTxt, propuestasTxt, cobrarFijosTxt, webbyTxt;
    final float pct;
    final int avisos, pendientes, hoy, porCerrar, realizados, propuestas;
    final Integer solicitudes, webbyClics;
    final boolean fresco;

    AuroraPintor(int wPx, int hPx, float u, JSONObject d, boolean sinClave, long at) {
        bmp = Bitmap.createBitmap(Math.max(1, wPx), Math.max(1, hPx), Bitmap.Config.ARGB_8888);
        c = new Canvas(bmp);
        W = wPx; H = hPx; this.u = u;
        this.sinClave = sinClave;
        JSONObject din = d.optJSONObject("dinero");
        hayDinero = din != null;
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
        cuenta = !hayDinero ? "—" : ("—".equals(tot) ? balance : tot);
        pct = din != null && ing > 0 ? (float) Math.min(1.0, Math.abs(gas) / ing) : -1f;
        avisos = d.optInt("avisos", 0);
        solicitudes = d.has("solicitudes") && !d.isNull("solicitudes") ? d.optInt("solicitudes") : null;
        pendientes = d.optInt("pendientes", 0);
        hoy = d.optInt("trabajos_hoy", 0);
        porCerrar = d.optInt("por_cerrar", 0);
        realizados = d.has("realizados") && !d.isNull("realizados")
                ? d.optInt("realizados", 0)
                : (d.has("trabajos_realizados") && !d.isNull("trabajos_realizados") ? d.optInt("trabajos_realizados", 0) : porCerrar);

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
        proximo = !proxRaw.isEmpty() ? proxRaw : (hoy > 0 ? hoy + (hoy == 1 ? " trabajo hoy" : " trabajos hoy") : "Sin trabajos próximos");

        // 2) Solicitudes nuevas de las 3 webs
        solicitudesTxt = solicitudes == null ? "—" : (solicitudes == 0 ? "Sin nuevas" : solicitudes + (solicitudes == 1 ? " nueva" : " nuevas"));

        // 3) Propuestas de Agentes esperando tu «sí»
        propuestas = d.has("propuestas") && !d.isNull("propuestas") ? d.optInt("propuestas", 0)
                : (d.has("propuestas_pendientes") && !d.isNull("propuestas_pendientes") ? d.optInt("propuestas_pendientes", 0)
                : (d.has("oportunidades") && !d.isNull("oportunidades") ? d.optInt("oportunidades", 0) : -1));
        if (propuestas >= 0) {
            propuestasTxt = propuestas == 0 ? "Al día" : propuestas + " esperando «sí»";
        } else {
            propuestasTxt = avisos + (avisos == 1 ? " aviso" : " avisos");
        }

        // 4) Por cobrar / recibos fijos del mes
        double porCobrar = d.has("por_cobrar") && !d.isNull("por_cobrar") ? d.optDouble("por_cobrar", Double.NaN)
                : (din != null && din.has("por_cobrar") && !din.isNull("por_cobrar") ? din.optDouble("por_cobrar", Double.NaN) : Double.NaN);
        double fijosMes = d.has("recibos_fijos") && !d.isNull("recibos_fijos") ? d.optDouble("recibos_fijos", Double.NaN)
                : (d.has("fijos_pendientes") && !d.isNull("fijos_pendientes") ? d.optDouble("fijos_pendientes", Double.NaN)
                : (din != null && din.has("falta") && !din.isNull("falta") ? din.optDouble("falta", Double.NaN) : Double.NaN));
        String cobStr = Double.isNaN(porCobrar) ? "—" : NucleoWidget.euros(porCobrar);
        String fijStr = Double.isNaN(fijosMes) ? falta : NucleoWidget.euros(fijosMes);
        if (!"—".equals(cobStr) && !"—".equals(fijStr)) cobrarFijosTxt = cobStr + " / " + fijStr;
        else if (!"—".equals(cobStr)) cobrarFijosTxt = "Cobrar " + cobStr;
        else if (!"—".equals(fijStr)) cobrarFijosTxt = "Fijos " + fijStr;
        else cobrarFijosTxt = "—";

        // 5) Pulso rápido de Webs (Webby — clics de ayer)
        JSONObject wb = d.optJSONObject("webby");
        if (d.has("webby_clics") && !d.isNull("webby_clics")) webbyClics = d.optInt("webby_clics");
        else if (d.has("clics_ayer") && !d.isNull("clics_ayer")) webbyClics = d.optInt("clics_ayer");
        else if (wb != null && wb.has("clics_ayer") && !wb.isNull("clics_ayer")) webbyClics = wb.optInt("clics_ayer");
        else webbyClics = null;
        webbyTxt = webbyClics == null ? "Sin datos aún" : webbyClics + (webbyClics == 1 ? " clic ayer" : " clics ayer");

        Calendar cal = Calendar.getInstance(TimeZone.getTimeZone("Europe/Madrid"));
        if (at > 0) cal.setTimeInMillis(at);
        String mes = MESES[cal.get(Calendar.MONTH)];
        subtitulo = sinClave ? "Abre Núcleo para activarlo" : at > 0 ? mes + " · " + NucleoWidget.hora(at) : mes;
        fresco = at > 0 && System.currentTimeMillis() - at < 2 * 3600_000L;
    }

    // =================== Los tres tamaños ===================

    /** Grande: cabecera · hero coral · generado/gastado · realizados/pendientes · próxima cita/solicitudes · propuestas/por cobrar · webby · botón Nova.
     *  Reparto: 2.5 / 8 / 1.5 / 18.5 / 1.5 / 11.5 / 1.5 / 10.5 / 1.5 / 10.5 / 1.5 / 10.5 / 1.5 / 8.5 / 1.5 / 8.5 / 2 = 100. */
    Bitmap grande() {
        fondo();
        float px = 14 * u, y = H * .025f, gap = 8 * u;

        float hh = H * .08f;
        cabecera(new RectF(px, y, W - px, y + hh), true, false);
        y += hh + H * .015f;

        float heroH = H * .185f;
        heroCoral(new RectF(px, y, W - px, y + heroH), true);
        y += heroH + H * .015f;

        float mh = H * .115f, cw = (W - 2 * px - gap) / 2;
        tarjetaMovimiento(new RectF(px, y, px + cw, y + mh), true, "Dinero generado");
        tarjetaMovimiento(new RectF(px + cw + gap, y, W - px, y + mh), false, "Dinero gastado");
        y += mh + H * .015f;

        float th = H * .105f;
        tarjetaTrabajo(new RectF(px, y, px + cw, y + th), I_CHECK, MINT_TXT, String.valueOf(realizados), "Realizados");
        tarjetaTrabajo(new RectF(px + cw + gap, y, W - px, y + th), I_TRUCK, AMBER, String.valueOf(pendientes), "Pendientes");
        y += th + H * .015f;

        float ah = H * .105f;
        tarjetaInfo(new RectF(px, y, px + cw, y + ah), I_CAL, MINT_TXT, "Próximo trabajo", proximo, hoy > 0);
        boolean haySol = solicitudes != null && solicitudes > 0;
        tarjetaInfo(new RectF(px + cw + gap, y, W - px, y + ah), I_INBOX, haySol ? EMBER : BLANCO, "Solicitudes webs", solicitudesTxt, haySol);
        y += ah + H * .015f;

        boolean hayProp = propuestas > 0 || avisos > 0;
        tarjetaInfo(new RectF(px, y, px + cw, y + ah), I_SPARK, hayProp ? EMBER : BLANCO, "Propuestas agentes", propuestasTxt, hayProp);
        tarjetaInfo(new RectF(px + cw + gap, y, W - px, y + ah), I_WALLET, AMBER, "Cobrar / Fijos mes", cobrarFijosTxt, false);
        y += ah + H * .015f;

        float wh = H * .085f;
        tarjetaBarra(new RectF(px, y, W - px, y + wh), I_GLOBE, MINT_TXT, "Pulso Webs (Webby)", webbyTxt);
        y += wh + H * .015f;

        float nh = H * .085f;
        botonNova(new RectF(px, y, W - px, y + nh), "Hablar con mi agente (Nova)");
        return bmp;
    }

    /** Mediano: cabecera · hero coral + generado/gastado · realizados/pendientes · info compacta (cita/cobros + webs/propuestas) · botón Nova.
     *  Reparto: 3.5 / 11.5 / 2.5 / 27.5 / 2.5 / 14 / 2.5 / 18.5 / 2.5 / 12.5 / 2.5 = 100. */
    Bitmap mediano() {
        fondo();
        float px = 14 * u, y = H * .035f, gap = 8 * u;

        float hh = H * .115f;
        cabecera(new RectF(px, y, W - px, y + hh), false, true);
        y += hh + H * .025f;

        float bh = H * .275f;
        float hw = (W - 2 * px - gap) * .54f;
        heroCoral(new RectF(px, y, px + hw, y + bh), false);
        float rx = px + hw + gap, rh = (bh - gap) / 2;
        tarjetaMovimiento(new RectF(rx, y, W - px, y + rh), true, "Generado");
        tarjetaMovimiento(new RectF(rx, y + rh + gap, W - px, y + bh), false, "Gastado");
        y += bh + H * .025f;

        float th = H * .14f, cw = (W - 2 * px - gap) / 2;
        tarjetaTrabajo(new RectF(px, y, px + cw, y + th), I_CHECK, MINT_TXT, String.valueOf(realizados), "Realizados");
        tarjetaTrabajo(new RectF(px + cw + gap, y, W - px, y + th), I_TRUCK, AMBER, String.valueOf(pendientes), "Pendientes");
        y += th + H * .025f;

        float ih = H * .185f;
        tarjetaInfoDoble(new RectF(px, y, px + cw, y + ih), I_CAL, MINT_TXT,
                "Próx. trabajo: " + proximo, "Cobrar/Fijos: " + cobrarFijosTxt);
        String solProp = (solicitudes == null ? "—" : solicitudes) + " sol · " + (propuestas >= 0 ? propuestas + " prop" : avisos + " av");
        tarjetaInfoDoble(new RectF(px + cw + gap, y, W - px, y + ih), I_GLOBE, (solicitudes != null && solicitudes > 0) || propuestas > 0 ? EMBER : BLANCO,
                solProp, "Webby: " + webbyTxt);
        y += ih + H * .025f;

        float nh = H * .125f;
        botonNova(new RectF(px, y, W - px, y + nh), "Hablar con Nova");
        return bmp;
    }

    /** Pequeño: cabecera · dinero en cuenta · realizados/pendientes · botón coral Hablar con Nova.
     *  Reparto: 6 / 14 / 4 / 26 / 4 / 22 / 4 / 16 / 4 = 100. */
    Bitmap pequeno() {
        fondo();
        float px = 12 * u, y = H * .06f, gap = 6 * u;

        float hh = H * .14f;
        cabecera(new RectF(px, y, W - px, y + hh), false, false);
        y += hh + H * .04f;

        float dh = H * .26f;
        tarjetaCuentaPequena(new RectF(px, y, W - px, y + dh));
        y += dh + H * .04f;

        float th = H * .22f, cw = (W - 2 * px - gap) / 2;
        tarjetaTrabajoCompacta(new RectF(px, y, px + cw, y + th), String.valueOf(realizados), "Realizados", MINT_TXT);
        tarjetaTrabajoCompacta(new RectF(px + cw + gap, y, W - px, y + th), String.valueOf(pendientes), "Pendientes", AMBER);
        y += th + H * .04f;

        float nh = H * .16f;
        botonNova(new RectF(px, y, W - px, y + nh), "Hablar con Nova");
        return bmp;
    }

    // =================== Piezas Bento Oscuro ===================

    private void fondo() {
        RectF r = new RectF(0, 0, W, H);
        float rad = 24 * u;
        Paint base = aa();
        base.setColor(FONDO);
        c.drawRoundRect(r, rad, rad, base);
        bordeFino(r, rad, BORDE);
    }

    private void tarjetaBento(RectF r, float rad) {
        Paint p = aa();
        p.setColor(TARJETA);
        c.drawRoundRect(r, rad, rad, p);
        bordeFino(r, rad, BORDE);
    }

    private void bordeFino(RectF r, float rad, int color) {
        Paint s = aa();
        s.setStyle(Paint.Style.STROKE);
        s.setStrokeWidth(Math.max(1f, 1f * u));
        s.setColor(color);
        RectF b = new RectF(r);
        b.inset(.5f * u, .5f * u);
        c.drawRoundRect(b, rad, rad, s);
    }

    private void cabecera(RectF r, boolean refresco, boolean chips) {
        float h = r.height();
        float logo = Math.min(26 * u, h * .9f);
        float ly = r.centerY() - logo / 2;
        logo(new RectF(r.left, ly, r.left + logo, ly + logo));
        float tx = r.left + logo + 8 * u;
        boolean conSub = h >= 28 * u && W > 200 * u;
        Paint t = texto(Math.min(14.5f, h / u * .48f), BLANCO, 1);
        if (conSub) {
            Paint s = texto(10f, MUT2, 0);
            float bloque = alto(t) + 2.5f * u + alto(s);
            float top = r.centerY() - bloque / 2;
            dibujarArriba("Núcleo", tx, top, t);
            float sy = top + alto(t) + 2.5f * u;
            Paint dot = aa();
            dot.setColor(sinClave ? AMBER : fresco ? MINT : AMBER);
            float dr = 2.6f * u;
            c.drawCircle(tx + dr, sy + alto(s) / 2, dr, dot);
            float derOcupado = refresco ? 36 * u : (chips ? 96 * u : 42 * u);
            float maxW = r.right - derOcupado - (tx + 2 * dr + 5 * u);
            ajustar(s, subtitulo, maxW);
            dibujarArriba(subtitulo, tx + 2 * dr + 5 * u, sy, s);
        } else {
            dibujarCentro("Núcleo", tx, r.centerY(), t);
        }

        if (refresco) {
            float d = Math.min(26 * u, h * .85f);
            RectF p = new RectF(r.right - d, r.centerY() - d / 2, r.right, r.centerY() + d / 2);
            tarjetaBento(p, d / 2);
            icono(I_REFRESH, p.centerX(), p.centerY(), d * .46f, BLANCO, 2f);
        } else if (chips) {
            float ch = Math.min(24 * u, h * .84f);
            float x = chip(r.right, r.centerY(), ch, I_INBOX, solicitudes == null ? "—" : String.valueOf(solicitudes), solicitudes == null, false);
            chip(x - 6 * u, r.centerY(), ch, I_BELL, String.valueOf(avisos), false, avisos > 0);
        } else {
            float ch = Math.min(22 * u, h * .84f);
            chip(r.right, r.centerY(), ch, I_BELL, String.valueOf(avisos), false, avisos > 0);
        }
    }

    private float chip(float xDer, float cy, float h, String icono, String txt, boolean apagado, boolean encendido) {
        Paint t = texto(11, apagado ? 0x73FFFFFF : BLANCO, 1);
        float iw = h * .46f, pad = h * .34f;
        float w = pad + iw + 4 * u + t.measureText(txt) + pad;
        RectF r = new RectF(xDer - w, cy - h / 2, xDer, cy + h / 2);
        Paint f = aa();
        f.setColor(encendido ? 0x33FF5A2C : TARJETA);
        c.drawRoundRect(r, h / 2, h / 2, f);
        bordeFino(r, h / 2, encendido ? 0x80FF5A2C : BORDE);
        icono(icono, r.left + pad + iw / 2, cy, iw, apagado ? 0x73FFFFFF : (encendido ? EMBER : BLANCO), 2f);
        dibujarCentro(txt, r.left + pad + iw + 4 * u, cy, t);
        return r.left;
    }

    private void logo(RectF r) {
        float rad = r.width() * .32f;
        Paint p = aa();
        p.setColor(EMBER);
        c.drawRoundRect(r, rad, rad, p);
        Paint t = texto(r.height() / u * .48f, BLANCO, 2);
        t.setTextAlign(Paint.Align.CENTER);
        dibujarCentro("N", r.centerX(), r.centerY(), t);
    }

    private void heroCoral(RectF r, boolean conAnillo) {
        float rad = 18 * u;
        Paint p = aa();
        p.setShader(new LinearGradient(r.left, r.top, r.right, r.bottom, EMBER, EMBER_DARK, Shader.TileMode.CLAMP));
        c.drawRoundRect(r, rad, rad, p);
        bordeFino(r, rad, 0x33FFFFFF);

        float pad = 12 * u;
        float aro = conAnillo ? Math.min(r.height() - 18 * u, 68 * u) : 0;
        boolean verAro = conAnillo && aro >= 40 * u && r.width() > 210 * u;
        Paint l = texto(9.5f, 0xE6FFFFFF, 1);
        l.setLetterSpacing(.08f);
        float top = r.top + Math.max(8 * u, r.height() * .11f);
        dibujarArriba("DINERO EN CUENTA", r.left + pad, top, l);

        float chipH = Math.min(20 * u, r.height() * .22f);
        float chipTop = r.bottom - Math.max(8 * u, r.height() * .10f) - chipH;
        float maxW = r.width() - 2 * pad - (verAro ? aro + 12 * u : 0);
        float hueco = chipTop - (top + alto(l)) - 6 * u;
        Paint n = numero(Math.min(conAnillo ? 34 : 26, hueco / u * .95f), BLANCO);
        ajustar(n, cuenta, maxW);
        dibujarBase(cuenta, r.left + pad, chipTop - 6 * u, n);

        float x = chipHero(r.left + pad, chipTop, chipH, "Falta ", falta, maxW);
        if (conAnillo) {
            float resto = r.left + pad + maxW - (x + 6 * u);
            Paint prueba = texto(9.5f, BLANCO, 1);
            if (prueba.measureText("Bal. " + balance) + 18 * u <= resto) {
                chipHero(x + 6 * u, chipTop, chipH, "Bal. ", balance, resto);
            }
        }
        if (verAro) anillo(r.right - pad - aro / 2, r.centerY(), aro);
    }

    private void tarjetaCuentaPequena(RectF r) {
        float rad = 16 * u;
        tarjetaBento(r, rad);
        float pad = 11 * u;
        Paint l = texto(9f, MUT, 1);
        l.setLetterSpacing(.08f);
        dibujarArriba("DINERO EN CUENTA", r.left + pad, r.top + pad * .85f, l);
        Paint n = numero(Math.min(24, (r.height() - 2 * pad - alto(l)) / u * .9f), BLANCO);
        ajustar(n, cuenta, r.width() - 2 * pad);
        dibujarBase(cuenta, r.left + pad, r.bottom - pad * .85f, n);
    }

    private float chipHero(float x, float top, float h, String etq, String valor, float maxW) {
        Paint a = texto(9.5f, 0xD9FFFFFF, 0), b = texto(9.5f, BLANCO, 2);
        float pad = 8 * u;
        float w = pad + a.measureText(etq) + b.measureText(valor) + pad;
        if (w > maxW) { float k = maxW / w; a.setTextSize(a.getTextSize() * k); b.setTextSize(b.getTextSize() * k); w = maxW; }
        RectF r = new RectF(x, top, x + w, top + h);
        Paint f = aa();
        f.setColor(0x2E000000);
        c.drawRoundRect(r, h / 2, h / 2, f);
        dibujarCentro(etq, x + pad, r.centerY(), a);
        dibujarCentro(valor, x + pad + a.measureText(etq), r.centerY(), b);
        return r.right;
    }

    private void anillo(float cx, float cy, float d) {
        float sw = Math.max(4.5f * u, d * .09f);
        RectF r = new RectF(cx - d / 2 + sw / 2, cy - d / 2 + sw / 2, cx + d / 2 - sw / 2, cy + d / 2 - sw / 2);
        Paint t = aa();
        t.setStyle(Paint.Style.STROKE);
        t.setStrokeWidth(sw);
        t.setColor(0x33FFFFFF);
        c.drawOval(r, t);
        if (pct > 0) {
            Paint p = aa();
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(sw);
            p.setStrokeCap(Paint.Cap.ROUND);
            p.setColor(BLANCO);
            c.drawArc(r, -90, Math.max(2, pct * 360), false, p);
        }
        String v = pct < 0 ? "—" : Math.round(pct * 100) + "%";
        Paint n = numero(d / u * .22f, BLANCO);
        n.setTextAlign(Paint.Align.CENTER);
        Paint s = texto(d / u * .10f, 0xD9FFFFFF, 1);
        s.setTextAlign(Paint.Align.CENTER);
        float sep = n.getTextSize() * .2f;
        float top = cy - (alto(n) + sep + alto(s)) / 2;
        dibujarArriba(v, cx, top, n);
        dibujarArriba("GASTO", cx, top + alto(n) + sep, s);
    }

    private void tarjetaMovimiento(RectF r, boolean ingreso, String etiqueta) {
        float rad = 16 * u;
        tarjetaBento(r, rad);
        float pad = 10 * u, h = r.height();
        int col = ingreso ? MINT_TXT : ROSE_TXT;
        int colBg = ingreso ? 0x263BE3A0 : 0x26FF5C7A;
        Paint l = texto(10f, MUT, 0);
        Paint n = numero(Math.min(18, (h - 2 * pad) / u * .55f), col);
        float io = Math.min(20 * u, h * .44f);
        boolean apilado = h >= io + alto(n) + 2 * pad + 3 * u;
        String v = ingreso ? ingresos : gastos;

        if (apilado) {
            float y0 = r.top + pad;
            iconoPastilla(new RectF(r.left + pad, y0, r.left + pad + io, y0 + io), ingreso ? I_UP : I_DOWN, col, colBg);
            float lx = r.left + pad + io + 6 * u;
            ajustar(l, etiqueta, r.right - pad - lx);
            dibujarCentro(etiqueta, lx, y0 + io / 2, l);
            ajustar(n, v, r.width() - 2 * pad);
            dibujarBase(v, r.left + pad, r.bottom - pad, n);
        } else {
            io = Math.min(20 * u, h - 2 * pad * .7f);
            float iy = r.centerY() - io / 2;
            iconoPastilla(new RectF(r.left + pad * .8f, iy, r.left + pad * .8f + io, iy + io), ingreso ? I_UP : I_DOWN, col, colBg);
            float lx = r.left + pad * .8f + io + 6 * u, mw = r.right - pad * .8f - lx;
            l.setTextSize(Math.min(l.getTextSize(), h * .22f));
            n.setTextSize(Math.min(n.getTextSize(), (h - 2 * pad * .6f - alto(l) - 3 * u) / .72f));
            ajustar(l, etiqueta, mw);
            ajustar(n, v, mw);
            float sep = 3 * u;
            float top = r.centerY() - (alto(l) + sep + alto(n)) / 2;
            dibujarArriba(etiqueta, lx, top, l);
            dibujarArriba(v, lx, top + alto(l) + sep, n);
        }
    }

    private void tarjetaTrabajo(RectF r, String icono, int col, String num, String etiqueta) {
        float rad = 16 * u;
        tarjetaBento(r, rad);
        float pad = 10 * u, h = r.height();
        float io = Math.min(22 * u, h * .50f);
        RectF ic = new RectF(r.left + pad, r.centerY() - io / 2, r.left + pad + io, r.centerY() + io / 2);
        iconoPastilla(ic, icono, col, (col & 0x00FFFFFF) | 0x24000000);

        Paint n = numero(Math.min(18, h / u * .48f), BLANCO);
        n.setTextAlign(Paint.Align.RIGHT);
        float nw = n.measureText(num);
        dibujarCentro(num, r.right - pad, r.centerY(), n);

        Paint l = texto(10.5f, MUT, 1);
        float lx = ic.right + 7 * u;
        float maxW = r.right - pad - nw - 6 * u - lx;
        ajustar(l, etiqueta, maxW);
        dibujarCentro(etiqueta, lx, r.centerY(), l);
    }

    private void tarjetaTrabajoCompacta(RectF r, String num, String etiqueta, int col) {
        float rad = 14 * u;
        tarjetaBento(r, rad);
        float pad = 8 * u;
        Paint n = numero(Math.min(17, r.height() / u * .45f), col);
        Paint l = texto(9.5f, MUT, 0);
        ajustar(l, etiqueta, r.width() - 2 * pad);
        float sep = 3 * u;
        float top = r.centerY() - (alto(n) + sep + alto(l)) / 2;
        dibujarArriba(num, r.left + pad, top, n);
        dibujarArriba(etiqueta, r.left + pad, top + alto(n) + sep, l);
    }

    private void tarjetaInfo(RectF r, String icono, int col, String etiqueta, String valor, boolean punto) {
        float rad = 15 * u;
        tarjetaBento(r, rad);
        float pad = 9 * u, h = r.height();
        float io = Math.min(20 * u, h * .48f);
        RectF ic = new RectF(r.left + pad, r.centerY() - io / 2, r.left + pad + io, r.centerY() + io / 2);
        iconoPastilla(ic, icono, col, (col & 0x00FFFFFF) | 0x24000000);
        if (punto) {
            Paint d = aa();
            d.setColor(EMBER);
            c.drawCircle(ic.right, ic.top, 3 * u, d);
        }
        float lx = ic.right + 7 * u, maxW = r.right - pad - lx;
        Paint l = texto(9.5f, MUT2, 0);
        Paint v = texto(10.5f, BLANCO, 1);
        ajustar(l, etiqueta, maxW);
        ajustar(v, valor, maxW);
        float sep = 2.5f * u;
        float top = r.centerY() - (alto(l) + sep + alto(v)) / 2;
        dibujarArriba(etiqueta, lx, top, l);
        dibujarArriba(valor, lx, top + alto(l) + sep, v);
    }

    private void tarjetaBarra(RectF r, String icono, int col, String etiqueta, String valor) {
        float rad = 14 * u;
        tarjetaBento(r, rad);
        float pad = 10 * u, h = r.height();
        float io = Math.min(18 * u, h * .54f);
        RectF ic = new RectF(r.left + pad, r.centerY() - io / 2, r.left + pad + io, r.centerY() + io / 2);
        iconoPastilla(ic, icono, col, (col & 0x00FFFFFF) | 0x24000000);

        Paint v = texto(10.5f, BLANCO, 1);
        v.setTextAlign(Paint.Align.RIGHT);
        float vw = Math.min(r.width() * .42f, v.measureText(valor));
        ajustar(v, valor, r.width() * .42f);
        dibujarCentro(valor, r.right - pad, r.centerY(), v);

        Paint l = texto(10f, MUT, 0);
        float lx = ic.right + 7 * u;
        float maxW = r.right - pad - vw - 8 * u - lx;
        ajustar(l, etiqueta, maxW);
        dibujarCentro(etiqueta, lx, r.centerY(), l);
    }

    private void tarjetaInfoDoble(RectF r, String icono, int col, String linea1, String linea2) {
        float rad = 14 * u;
        tarjetaBento(r, rad);
        float pad = 8 * u, h = r.height();
        float io = Math.min(18 * u, h * .46f);
        RectF ic = new RectF(r.left + pad, r.centerY() - io / 2, r.left + pad + io, r.centerY() + io / 2);
        iconoPastilla(ic, icono, col, (col & 0x00FFFFFF) | 0x24000000);
        float lx = ic.right + 6 * u, maxW = r.right - pad - lx;
        Paint p1 = texto(9.8f, BLANCO, 1);
        Paint p2 = texto(9.2f, MUT, 0);
        ajustar(p1, linea1, maxW);
        ajustar(p2, linea2, maxW);
        float sep = 3 * u;
        float top = r.centerY() - (alto(p1) + sep + alto(p2)) / 2;
        dibujarArriba(linea1, lx, top, p1);
        dibujarArriba(linea2, lx, top + alto(p1) + sep, p2);
    }

    private void botonNova(RectF r, String textoBtn) {
        float rad = Math.min(r.height() / 2, 16 * u);
        Paint p = aa();
        p.setShader(new LinearGradient(r.left, r.top, r.right, r.bottom, EMBER, EMBER_DARK, Shader.TileMode.CLAMP));
        c.drawRoundRect(r, rad, rad, p);
        bordeFino(r, rad, 0x33FFFFFF);

        float io = Math.min(18 * u, r.height() * .48f);
        Paint t = texto(Math.min(13, r.height() / u * .38f), BLANCO, 2);
        float maxTw = r.width() - 24 * u - io - 6 * u;
        ajustar(t, textoBtn, maxTw);
        float totalW = io + 6 * u + t.measureText(textoBtn);
        float startX = r.centerX() - totalW / 2;
        icono(I_MIC, startX + io / 2, r.centerY(), io, BLANCO, 2.2f);
        dibujarCentro(textoBtn, startX + io + 6 * u, r.centerY(), t);
    }

    // =================== Utilidades de dibujo ===================

    private void iconoPastilla(RectF r, String icono, int colIcono, int colFondo) {
        float rad = r.width() * .32f;
        Paint p = aa();
        p.setColor(colFondo);
        c.drawRoundRect(r, rad, rad, p);
        icono(icono, r.centerX(), r.centerY(), r.width() * .56f, colIcono, 2.2f);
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
