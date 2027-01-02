package es.armamuebles.nucleo;

import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Typeface;
import android.os.Build;

import androidx.core.graphics.PathParser;

import org.json.JSONObject;

/**
 * Dibuja los widgets de Núcleo con el mismo diseño que la app (casi negro, tarjetas gris oscuro y un solo verde lima).
 * Las medidas van en dp (u = píxeles por dp) y el reparto vertical en % del alto,
 * igual que las zonas táctiles de los layouts (widget_*.xml).
 */
final class AuroraPintor {
    static final int BLANCO = 0xFFF7F8F8, LIMA = 0xFFC6F432, TINTA = 0xFF14171A;
    static final int FONDO = 0xFF0D0F11, TARJETA = 0xFF1C2023, PISTA = 0xFF343A3F, GRIS = 0xFFB1B8BE, ROJO = 0xFFF08A95;

    // Rangos del mes: los mismos importes y colores que movil/rangos.js (si cambian allí, cambian aquí)
    static final String[] GRADOS = { "Bronce", "Plata", "Oro", "Diamante" };
    static final int[] RC = { 0xFFF0B98A, 0xFFDFE6F3, 0xFFFFD166, 0xFFA9C8FF }, RO = { 0xFF8A5A35, 0xFF66738C, 0xFF8F6A10, 0xFF33558F };
    static final int[] RV = { 0xFFE0874A, 0xFFB9C6DA, 0xFFFFC02E, 0xFF4F9BFF }; // bronce, plata, oro y diamante, vivos para el escudo
    static final double[] EMPRESA = { 0, 2000, 3500, 5000, 5700, 6400, 7000, 7300, 7600, 8000, 8500, 9000 };
    static final double[] UBER = { 0, 2000, 3500, 5000, 5300, 5600, 6000, 6150, 6300, 6500, 6750, 7000 };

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

    static final String I_ROBOT = "M8 8h8a3 3 0 0 1 3 3v4a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-4a3 3 0 0 1 3-3zM12 8V5M9.5 12v1M14.5 12v1M3 12v3M21 12v3";

    final Bitmap bmp;
    final Canvas c;
    final float W, H, u;

    // Datos reales del JSON
    final boolean sinClave, hayDinero, muestra;
    final String trabIng, trabGas, disponible, ahorro; // del trabajo este mes, lo que hay para gastar y lo guardado
    final String cuenta, falta, ingresos, gastos, balance, proximo;
    final int avisos, pendientes, hoy, propuestas;
    final Integer solicitudes, webbyClics, realizados;
    // Mediano (27-12-2026): lo que espera Compay, lo facturado y «faltan tantos de tantos»
    final double facturado, uber;
    final String gastado, pagarN, pagarDe, cobrarN, cobrarDe, nocaTitulo, nocaDetalle, nocaEstado;
    final int nocaN;
    final boolean nocaViva, nocaCon;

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

        facturado = tr == null ? 0 : cifraDe(tr, "ingresos");
        uber = cifraDe(d, "uber");
        // Todo tu dinero: bancos y en mano + ahorro + efectivo de la empresa. Si falta un dato, «—»
        boolean hay = hayCifra(d, "disponible") && hayCifra(d, "ahorro") && hayCifra(d, "empresa_caja");
        String tengo = hay ? NucleoWidget.euros(d.optDouble("disponible") + d.optDouble("ahorro") + d.optDouble("empresa_caja")) : "—";
        cuenta = hay ? tengo : tot; // el mismo total en los tres widgets
        // Todo lo gastado este mes, empresa y personal juntos. La parte personal la apunta la app: si es de otro mes, «—»
        java.text.SimpleDateFormat fm = new java.text.SimpleDateFormat("yyyy-MM", java.util.Locale.US);
        fm.setTimeZone(java.util.TimeZone.getTimeZone("Europe/Madrid"));
        boolean hayGas = tr != null && hayCifra(tr, "gastos") && din != null && hayCifra(din, "gastos") && fm.format(new java.util.Date()).equals(din.optString("mes"));
        gastado = hayGas ? NucleoWidget.euros(tr.optDouble("gastos") + Math.abs(gas)) : "—";
        JSONObject pg = d.optJSONObject("pagar"), cb = d.optJSONObject("cobrar"), nc = d.optJSONObject("noca");
        pagarN = pg == null ? "—" : String.valueOf(pg.optInt("faltan"));
        pagarDe = pg == null ? "" : " de " + pg.optInt("de");
        cobrarN = cb == null ? "—" : String.valueOf(cb.optInt("faltan"));
        cobrarDe = cb == null ? "" : " de " + cb.optInt("de");
        nocaN = nc == null || muestra ? 0 : nc.optInt("n");
        String tipo = nc == null || nc.isNull("tipo") ? "" : nc.optString("tipo");
        nocaTitulo = "precio".equals(tipo) ? "Compay: confirma un precio" : "visita".equals(tipo) ? "Compay: elige día de visita"
                : "cierre".equals(tipo) ? "Compay: ¿cierro el trabajo?" : "duda".equals(tipo) ? "Compay tiene una duda" : "Compay: ¿lo envío?";
        String cli = nc == null || nc.isNull("cliente") ? "" : nc.optString("cliente").trim(), rt = nc == null || nc.isNull("ruta") ? "" : nc.optString("ruta").trim();
        nocaDetalle = cli + (cli.isEmpty() || rt.isEmpty() ? "" : " · ") + rt;
        nocaCon = nc != null && nc.optBoolean("conectada");
        nocaViva = nc != null && nc.optBoolean("activa") && nc.optBoolean("conectada");
        nocaEstado = nc == null || muestra ? "" : !nc.optBoolean("conectada") ? "Laptop apagada" : nocaViva ? "Trabajando" : "Comenzar";
    }

    private static boolean hayCifra(JSONObject o, String k) { return o.has(k) && !o.isNull(k) && !Double.isNaN(o.optDouble(k)); }
    private static double cifraDe(JSONObject o, String k) { return hayCifra(o, k) ? o.optDouble(k) : 0; }

    // =================== Los tres tamaños (mismo diseño que la app, 27-12-2026) ===================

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
        for (int i = 0; i < 4; i++) {
            float x = px + i * (w4 + g);
            cifra(new RectF(x, y, x + w4, y + h4), n[i], l[i]);
        }
        y += H * .22f;
        trabajo(new RectF(px, y, W - px, y + H * .14f));
        return bmp;
    }

    /** Mediano: aviso de Compay (o el próximo trabajo), los dos rangos y cuatro cuentas. Reparto: 10 / 42 / 7 / 66 / 7 / 44 / 10 = 186 (igual que widget_mediano.xml). */
    Bitmap mediano() {
        fondo();
        // e = dp a la escala del widget: el diseño está hecho a 360 × 186
        float e = Math.max(.74f, Math.min(1.2f, Math.min(H / (186 * u), W / (360 * u)))), v = H / 186f, px = 11 * u, g = 7 * u, y = 10 * v;
        aviso(new RectF(px, y, W - px, y + 42 * v), e);
        y += 49 * v;
        float w2 = (W - 2 * px - g) / 2;
        rango(new RectF(px, y, px + w2, y + 66 * v), "Empresa", facturado, EMPRESA, e);
        rango(new RectF(px + w2 + g, y, W - px, y + 66 * v), "Uber", uber, UBER, e);
        y += 73 * v;
        RectF r = new RectF(px, y, W - px, y + 44 * v);
        tarjeta(r, TARJETA, 17 * u);
        String[] l = { "Ahorrado", "Gastos", "Por pagar", "Por cobrar" };
        String[] n = { ahorro, gastado, pagarN, cobrarN }, s = { "", "", pagarDe, cobrarDe };
        float w4 = r.width() / 4;
        Paint raya = aa();
        raya.setColor(PISTA);
        for (int i = 0; i < 4; i++) {
            float x = r.left + i * w4;
            if (i > 0) c.drawRect(x - u / 2, r.top + r.height() * .12f, x + u / 2, r.bottom - r.height() * .12f, raya);
            cuenta(new RectF(x + 4 * u, r.top, x + w4 - 4 * u, r.bottom), l[i], muestra ? "•••" : n[i], muestra ? "" : s[i], i == 0 ? LIMA : i == 1 ? ROJO : BLANCO, e);
        }
        return bmp;
    }

    /** Verde si Compay necesita a Luis; si no, el próximo trabajo y cómo está Compay. */
    private void aviso(RectF r, float e) {
        boolean pide = nocaN > 0;
        tarjeta(r, pide ? LIMA : TARJETA, 18 * u);
        float cy = r.centerY(), x = r.left + 12 * u, tam = 22 * u * e, der = r.right - 12 * u;
        icono(pide ? I_ROBOT : I_TRUCK, x + tam / 2, cy, tam, pide ? TINTA : LIMA, 2.1f);
        x += tam + 10 * u;
        if (pide) {
            float d = 26 * u * e;
            Paint f = aa(), t = numero(13 * e, LIMA);
            String s = nocaN > 99 ? "99" : String.valueOf(nocaN);
            f.setColor(TINTA);
            c.drawCircle(der - d / 2, cy, d / 2, f);
            dibujarCentro(s, der - d / 2 - t.measureText(s) / 2, cy, t);
            der -= d + 8 * u;
        } else if (nocaCon && !nocaEstado.isEmpty() && !sinClave) {
            // Botón: ■ Trabajando (toca y para) o ▶ Comenzar. Cabe en la zona z_noca de widget_mediano.xml.
            Paint t = texto(11.5f * e, nocaViva ? LIMA : TINTA, 2), f = aa();
            float ic = 9 * u * e, w = Math.min(r.width() * .33f, t.measureText(nocaEstado) + ic + 28 * u * e), alto = 28 * u * e, x0 = der - w + 4 * u;
            tarjeta(new RectF(x0, cy - alto / 2, x0 + w, cy + alto / 2), nocaViva ? 0xFF2C3518 : LIMA, alto / 2);
            f.setColor(nocaViva ? LIMA : TINTA);
            float ix = x0 + 11 * u * e;
            if (nocaViva) c.drawRoundRect(new RectF(ix, cy - ic / 2, ix + ic, cy + ic / 2), 2 * u, 2 * u, f);
            else { Path p = new Path(); p.moveTo(ix, cy - ic / 2); p.lineTo(ix + ic, cy); p.lineTo(ix, cy + ic / 2); p.close(); c.drawPath(p, f); }
            dibujarCentro(nocaEstado, ix + ic + 6 * u * e, cy, t);
            der = x0 - 8 * u;
        } else if (!nocaEstado.isEmpty() && !sinClave) {
            Paint t = texto(11 * e, GRIS, 1), f = aa();
            float w = t.measureText(nocaEstado);
            dibujarCentro(nocaEstado, der - w, cy, t);
            f.setColor(nocaViva ? LIMA : 0xFF737B82);
            c.drawCircle(der - w - 9 * u, cy, 3.5f * u, f);
            der -= w + 20 * u;
        }
        String l1, l2;
        if (pide) { l1 = nocaTitulo; l2 = nocaDetalle; }
        else if (sinClave) { l1 = "Abre TRAMO"; l2 = "Entra una vez y el widget se rellena solo"; }
        else if (muestra) { l1 = "Próximo trabajo"; l2 = "Día y hora"; }
        else {
            String[] t = proximo.split(" · ");
            if (t.length >= 3) {
                l1 = t[0] + " " + t[1] + " · " + t[2];
                StringBuilder sb = new StringBuilder();
                for (int i = 3; i < t.length; i++) sb.append(i > 3 ? " · " : "").append(t[i]);
                l2 = sb.length() > 0 ? sb.toString() : "Tu próximo trabajo";
            } else { l1 = proximo; l2 = pendientes > 0 ? pendientes + " por hacer" : "Agenda libre"; }
        }
        Paint a = texto(13.5f * e, pide ? TINTA : BLANCO, 2), b = texto(11 * e, pide ? TINTA : GRIS, 1);
        ajustarHasta(a, l1, der - x, 11);
        if (l2.isEmpty()) { dibujarCentro(recorta(l1, a, der - x), x, cy, a); return; }
        float sep = 7 * u * e, y = cy - (alto(a) + sep + alto(b)) / 2;
        dibujarArriba(recorta(l1, a, der - x), x, y, a);
        dibujarArriba(recorta(l2, b, der - x), x, y + alto(a) + sep, b);
    }

    /** Insignia, nombre, lo ganado este mes, barra y lo que falta para el escalón siguiente. */
    private void rango(RectF r, String nombre, double valor, double[] escala, float e) {
        tarjeta(r, TARJETA, 17 * u);
        int i = 0;
        while (i + 1 < escala.length && valor >= escala[i + 1]) i++;
        int grado = i / 3, paso = i % 3;
        boolean tope = i + 1 == escala.length;
        double parte = muestra ? .4 : tope ? 1 : (valor - escala[i]) / (escala[i + 1] - escala[i]);
        float iw = 38 * u * e, x = r.left + 8 * u, der = r.right - 10 * u;
        insignia(x, r.centerY() - iw * 54 / 96, iw, grado, paso + 1);
        x += iw + 7 * u;
        Paint a = texto(11 * e, GRIS, 0), n = numero(13 * e, BLANCO), t = texto(15 * e, RC[grado], 2), f = texto(10.5f * e, GRIS, 0);
        String v = muestra ? "••• €" : sinClave ? "—" : NucleoWidget.euros(valor), rn = GRADOS[grado] + " " + (paso + 1);
        String ft = muestra ? "Lo que falta" : tope ? "Lo más alto" : "Faltan " + NucleoWidget.euros(Math.ceil(escala[i + 1] - valor));
        ajustar(n, v, der - x - a.measureText(nombre) - 6 * u);
        ajustar(t, rn, der - x);
        ajustar(f, ft, der - x);
        boolean linea = r.height() >= 56 * u * e;
        float bh = 5 * u * e, s = Math.min(7.5f * u * e, (r.height() - 10 * u - alto(n) - alto(t) - bh - (linea ? alto(f) : 0)) / (linea ? 3 : 2));
        float y = r.centerY() - (alto(n) + s + alto(t) + s + bh + (linea ? s + alto(f) : 0)) / 2;
        dibujarBase(nombre, x, y + alto(n), a);
        dibujarBase(v, der - n.measureText(v), y + alto(n), n);
        y += alto(n) + s;
        dibujarArriba(rn, x, y, t);
        y += alto(t) + s;
        tarjeta(new RectF(x, y, der, y + bh), PISTA, bh / 2);
        if (parte > 0) tarjeta(new RectF(x, y, x + Math.max(bh, (float) ((der - x) * Math.min(1, parte))), y + bh), LIMA, bh / 2);
        if (linea) dibujarArriba(ft, x, y + bh + s, f);
    }

    /** La misma insignia que la app (dibujo de 48 × 54), con un punto por escalón. */
    private void insignia(float x, float y, float w, int grado, int puntos) {
        float k = w / 48;
        String esc = "M24 3l15 7v15.500L24 44 9 25.500V10z"; // escudo lleno, con el color vivo de su rango
        forma("M2 12l9 4.500v15zM46 12l-9 4.500v15z", x, y, k, RO[grado], 0);
        forma(esc, x, y, k, RV[grado], 0);
        forma("M24 3l15 7v15.500L24 44z", x, y, k, 0x33000000, 0); // media cara en sombra, para dar relieve
        forma(esc, x, y, k, RC[grado], 2.2f);
        forma("M16.500 14.500l7.500 9.500 7.500-9.500M24 24v10", x, y, k, TINTA, 3.6f);
        for (int i = 0; i < 3; i++) {
            Paint p = aa();
            p.setColor(i < puntos ? RC[grado] : 0xFF4A4F54);
            c.drawCircle(x + (15 + 9 * i) * k, y + 50 * k, 2.7f * k, p);
        }
    }

    private void forma(String datos, float x, float y, float k, int color, float grosor) {
        try {
            Path q = PathParser.createPathFromPathData(datos);
            Matrix m = new Matrix();
            m.setScale(k, k);
            m.postTranslate(x, y);
            q.transform(m);
            Paint p = aa();
            p.setColor(color);
            if (grosor > 0) { p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(grosor * k); p.setStrokeJoin(Paint.Join.ROUND); p.setStrokeCap(Paint.Cap.ROUND); }
            c.drawPath(q, p);
        } catch (Exception ignored) { }
    }

    /** Nombre arriba y cifra debajo, centrados; el «de 7» va más pequeño y en gris. */
    private void cuenta(RectF r, String et, String v, String de, int color, float e) {
        Paint l = texto(11 * e, GRIS, 0), n = numero(15.5f * e, color), s = texto(12 * e, GRIS, 1);
        ajustar(l, et, r.width());
        float w = n.measureText(v) + s.measureText(de);
        if (w > r.width()) { float q = r.width() / w; n.setTextSize(n.getTextSize() * q); s.setTextSize(s.getTextSize() * q); w = r.width(); }
        float sep = Math.min(7 * u * e, r.height() * .16f), y = r.centerY() - (alto(l) + sep + alto(n)) / 2, x = r.centerX() - w / 2;
        dibujarArriba(et, r.centerX() - l.measureText(et) / 2, y, l);
        y += alto(l) + sep + alto(n);
        dibujarBase(v, x, y, n);
        dibujarBase(de, x + n.measureText(v), y, s);
    }

    /** Pequeño. Reparto: 6 / 14 / 4 / 26 / 4 / 22 / 4 / 16 / 4 = 100 (igual que widget_pequeno.xml). */
    Bitmap pequeno() {
        fondo();
        float px = 12 * u, g = 8 * u, y = H * .06f, w2 = (W - 2 * px - g) / 2;
        cabecera(new RectF(px, y, W - px, y + H * .14f), false);
        y += H * .18f;
        total(new RectF(px, y, W - px, y + H * .26f), 32);
        y += H * .30f;
        cifra(new RectF(px, y, px + w2, y + H * .22f), num(pendientes), "Por hacer");
        cifra(new RectF(px + w2 + g, y, W - px, y + H * .22f), num(realizados), "Terminados");
        y += H * .26f;
        botonNova(new RectF(px, y, W - px, y + H * .16f));
        return bmp;
    }

    // =================== Piezas ===================

    private String num(Integer v) { return muestra ? "•" : v == null ? "—" : String.valueOf(v); }

    private void fondo() { tarjeta(new RectF(0, 0, W, H), FONDO, 28 * u); }

    private void tarjeta(RectF r, int color, float radio) {
        Paint p = aa();
        p.setColor(color);
        float rad = Math.min(radio, r.height() / 2);
        c.drawRoundRect(r, rad, rad, p);
    }

    /** Logo y nombre a la izquierda; propuestas, avisos y Compay a la derecha. */
    private void cabecera(RectF r, boolean ancha) {
        float h = r.height(), cy = r.centerY(), lg = Math.min(32 * u, h);
        RectF l = new RectF(r.left, cy - lg / 2, r.left + lg, cy + lg / 2);
        tarjeta(l, LIMA, lg * .34f);
        float lk = lg / 24; // la T con su tejado, como el logo de TRAMO
        forma("M5 11L12 5.5l7 5.5", l.left, l.top, lk, TINTA, 2.2f);
        forma("M7.5 13.500h9M12 13.500v6", l.left, l.top, lk, TINTA, 2.8f);

        float der = r.right;
        if (ancha) {
            float nw = Math.min(62 * u, h * 1.9f), nh = Math.min(34 * u, h);
            RectF nv = new RectF(der - nw, cy - nh / 2, der, cy + nh / 2);
            tarjeta(nv, LIMA, nh / 2);
            onda(nv.centerX(), cy, nh * .5f, TINTA);
            der = nv.left - 6 * u;
            der = chip(der, cy, Math.min(30 * u, h), I_BELL, muestra ? "•" : String.valueOf(avisos), avisos > 0) - 6 * u;
            if (propuestas > 0) der = chip(der, cy, Math.min(30 * u, h), I_SPARK, propuestas + (propuestas == 1 ? " espera tu sí" : " esperan tu sí"), true) - 6 * u;
        } else {
            der = chip(der, cy, Math.min(28 * u, h), I_BELL, muestra ? "•" : String.valueOf(avisos), avisos > 0) - 6 * u;
        }
        float tx = l.right + 8 * u;
        Paint t = texto(Math.min(17, h / u * .56f), BLANCO, 2);
        String titulo = sinClave ? "Abre TRAMO" : "TRAMO";
        if (t.measureText(titulo) > der - tx && !sinClave) return; // no cabe: se queda solo el logo
        ajustar(t, titulo, der - tx);
        dibujarCentro(titulo, tx, cy, t);
    }

    private float chip(float xDer, float cy, float h, String ico, String txt, boolean vivo) {
        Paint t = texto(12.5f, vivo ? TINTA : BLANCO, 2);
        float iw = h * .48f, pad = h * .34f, w = pad * 2 + iw + 4 * u + t.measureText(txt);
        RectF r = new RectF(xDer - w, cy - h / 2, xDer, cy + h / 2);
        Paint f = aa();
        f.setColor(vivo ? LIMA : TARJETA);
        c.drawRoundRect(r, h / 2, h / 2, f);
        icono(ico, r.left + pad + iw / 2, cy, iw, vivo ? TINTA : BLANCO, 2.2f);
        dibujarCentro(txt, r.left + pad + iw + 4 * u, cy, t);
        return r.left;
    }

    /** Lo que tienes en total, directamente sobre el fondo, y lo que falta por pagar debajo. */
    private void total(RectF r, float max) {
        String v = muestra ? "•••• €" : cuenta;
        boolean hayFalta = !muestra && !"—".equals(falta);
        String f = hayFalta ? "Falta por pagar " + falta : "";
        Paint l = texto(Math.min(13.5f, Math.max(12, r.height() / u * .2f)), GRIS, 1), s = new Paint(l);
        s.setTypeface(fuente(500));
        ajustar(l, "Tienes en total", r.width());
        if (hayFalta) ajustar(s, f, r.width());
        boolean cabe = hayFalta && r.height() >= 52 * u;
        float sep = Math.min(9 * u, r.height() * .11f), hueco = r.height() - alto(l) - sep - (cabe ? alto(s) + sep : 0);
        Paint n = numero(Math.min(max, hueco / u / .74f), LIMA);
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
        tarjeta(r, TARJETA, 18 * u);
        String v = muestra ? "•••• €" : (entra ? trabIng : trabGas), et = entra ? "Ingresos" : "Gastos";
        float pad = 13 * u, aw = r.width() - 2 * pad, h = r.height() / u;
        Paint l = texto(Math.min(13, h * .42f), GRIS, 0), n = numero(Math.min(19, h * .56f), entra ? LIMA : ROJO);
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

    private void cifra(RectF r, String v, String et) {
        tarjeta(r, TARJETA, 18 * u);
        float pad = 11 * u, aw = r.width() - 2 * pad, h = r.height() / u;
        Paint n = numero(Math.min(26, h * .46f), BLANCO), l = texto(Math.min(12.5f, h * .25f), GRIS, 1);
        ajustar(n, v, aw);
        ajustar(l, et, r.width() - 14 * u);
        float sep = 8 * u, y = r.centerY() - (alto(n) + sep + alto(l)) / 2, x = Math.min(r.left + pad, r.left + (r.width() - l.measureText(et)) / 2);
        dibujarArriba(v, x, y, n);
        dibujarArriba(et, x, y + alto(n) + sep, l);
    }

    /** Próximo trabajo: qué es y, debajo, cuándo. */
    private void trabajo(RectF r) {
        tarjeta(r, TARJETA, 18 * u);
        float pad = 9 * u, d = Math.min(34 * u, r.height() - 12 * u);
        RectF ic = new RectF(r.left + pad, r.centerY() - d / 2, r.left + pad + d, r.centerY() + d / 2);
        tarjeta(ic, FONDO, d * .36f);
        icono(I_TRUCK, ic.centerX(), ic.centerY(), d * .54f, LIMA, 2.1f);
        String[] t = proximo.split(" · ");
        String l1, l2;
        if (muestra) { l1 = "Próximo trabajo"; l2 = "Día y hora"; }
        else if (t.length >= 3) { StringBuilder sb = new StringBuilder(t[2]); for (int i = 3; i < t.length; i++) sb.append(" · ").append(t[i]); l1 = sb.toString(); l2 = t[0] + " · " + t[1]; }
        else { l1 = proximo; l2 = "Próximo trabajo"; }
        float x = ic.right + 10 * u, der = r.right - 13 * u;
        float h = r.height() / u;
        Paint a = texto(Math.min(14.5f, h * .37f), BLANCO, 2), b = texto(Math.min(13f, h * .33f), GRIS, 0);
        float sep = Math.min(7 * u, r.height() * .16f), y = r.centerY() - (alto(a) + sep + alto(b)) / 2;
        dibujarArriba(recorta(l1, a, der - x), x, y, a);
        dibujarArriba(recorta(l2, b, der - x), x, y + alto(a) + sep, b);
    }

    private void botonNova(RectF r) {
        tarjeta(r, LIMA, r.height() / 2);
        Paint t = texto(Math.min(14, r.height() / u * .44f), TINTA, 2);
        float oh = r.height() * .48f, ow = oh * 1.15f, w = ow + 9 * u + t.measureText("Compay"), x = r.centerX() - w / 2;
        onda(x + ow / 2, r.centerY(), oh, TINTA);
        dibujarCentro("Compay", x + ow + 9 * u, r.centerY(), t);
    }

    /** Las cinco barras de voz de Compay. */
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

    /** Encoge un poco si no cabe, sin bajar de «min» dp; lo que siga sin caber se recorta. */
    private void ajustarHasta(Paint p, String s, float maxW, float min) {
        float t = p.getTextSize();
        ajustar(p, s, maxW);
        if (p.getTextSize() < min * u) p.setTextSize(Math.min(t, min * u));
    }

    private static float alto(Paint p) { return p.getTextSize() * .72f; }

    private void dibujarArriba(String s, float x, float y, Paint p) { c.drawText(s, x, y + alto(p), p); }

    private void dibujarCentro(String s, float x, float cy, Paint p) { c.drawText(s, x, cy + alto(p) / 2, p); }

    private void dibujarBase(String s, float x, float base, Paint p) { c.drawText(s, x, base, p); }
}
