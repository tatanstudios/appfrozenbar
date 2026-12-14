import { Href, router, useFocusEffect } from 'expo-router';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BotonBloquear, VentanaMiPin } from '@/components/bloqueo';
import { Boton, Ventana } from '@/components/ui';
import { C, radio } from '@/constants/colores';
import { guardarOcultasAdmin, leerOcultasAdmin, ocultoAlAdmin, ordenarModulos } from '@/lib/menu';
import { getNegocio, getResumenNotificaciones } from '@/lib/operaciones';
import { getTurnoActual } from '@/lib/servicios';
import { confirmar } from '@/lib/aviso';
import { useConexion } from '@/lib/conexion';
import { useSesion } from '@/lib/sesion';

const KEEP_AWAKE = 'menu-inicio';

// Último orden del menú leído (se usa sin conexión)
let ordenGuardado: string[] | null = null;

export default function Inicio() {
  const { usuario, cajaId, puede, salir, refrescarUsuario } = useSesion();
  const { cola } = useConexion();
  const { width } = useWindowDimensions();
  // null = todavía no se sabe; sin turno abierto solo se consulta (caja, inventario, resumen).
  // ajeno: alguien se fue sin cerrar su turno; solo se puede cerrar para abrir el propio
  const [turno, setTurno] = useState<{ caja: string; de: string | null; mio: boolean; ajeno: boolean } | null>(null);
  const [saliendo, setSaliendo] = useState(false);
  const [miPin, setMiPin] = useState(false);
  const [orden, setOrden] = useState(ordenGuardado);
  const [ocultas, setOcultas] = useState(leerOcultasAdmin);
  const esAdmin = !!usuario?.roles.includes('admin');

  // Orden del menú elegido por el administrador (Ajustes › Orden del menú); sin conexión, el último leído
  useFocusEffect(useCallback(() => {
    getNegocio().then((n) => {
      ordenGuardado = n.orden_menu ?? null; setOrden(ordenGuardado);
      guardarOcultasAdmin(n.ocultar_admin); setOcultas(leerOcultasAdmin());
    }).catch(() => {});
  }, []));

  // Mientras el menú está en pantalla la tablet no se apaga ni se bloquea por inactividad.
  // Con el foco (no al montar): al entrar a otro módulo el menú sigue montado detrás
  useFocusEffect(useCallback(() => {
    activateKeepAwakeAsync(KEEP_AWAKE).catch(() => null);
    return () => { deactivateKeepAwake(KEEP_AWAKE).catch(() => null); };
  }, []));

  useFocusEffect(useCallback(() => {
    if (!cajaId) { setTurno(null); return; }
    getTurnoActual(cajaId)
      .then((r) => setTurno({
        caja: r.caja.nombre,
        de: r.turno?.usuario_apertura ?? null,
        mio: !!r.turno && r.turno.usuario_apertura_id === usuario?.id,
        ajeno: !!r.turno_ajeno,
      }))
      .catch(() => setTurno(null));
  }, [cajaId, usuario?.id]));

  // Notificaciones sin ver y permisos (el admin pudo cambiarlos): al volver a esta pantalla y cada minuto
  const [avisos, setAvisos] = useState(0);
  const cargarAvisos = useCallback(() => {
    getResumenNotificaciones().then((r) => setAvisos(r.no_leidas)).catch(() => null);
    refrescarUsuario();
  }, [refrescarUsuario]);
  useFocusEffect(cargarAvisos);
  useEffect(() => {
    const t = setInterval(cargarAvisos, 60 * 1000);
    return () => clearInterval(t);
  }, [cargarAvisos]);

  // El administrador entra al menú sin caja elegida: es como no tener turno, el aviso lleva a Caja
  const sinTurno = !cajaId || (turno !== null && turno.de === null);
  const turnoAjeno = !!turno?.ajeno;

  // Lo que el administrador se ocultó (web: Configuración › Ocultar en la tablet) no sale
  const visibles = ordenarModulos(orden).filter((m) => m.permisos.some(puede) && !ocultoAlAdmin(esAdmin, `inicio.${m.clave}`, ocultas));
  const columnas = width >= 1000 ? 3 : 2;
  const ancho = (Math.min(width, 1100) - 40 - 14 * (columnas - 1)) / columnas;

  const salirYa = async () => {
    setSaliendo(false);
    if (cola.length && !(await confirmar('Ventas sin enviar', `Hay ${cola.length} venta(s) hechas sin conexión que aún no llegan al servidor. Siguen guardadas en esta tablet y se envían cuando alguien vuelva a entrar con conexión.`, 'Salir igual'))) return;
    await salir();
    router.replace('/login');
  };

  return (
    <SafeAreaView style={e.pantalla}>
      <ScrollView contentContainerStyle={e.contenido}>
        <View style={e.cabecera}>
          <View style={{ flex: 1 }}>
            <Text style={e.marca}>The Frozen Bar</Text>
            <Text style={e.hola}>Hola, {usuario?.nombre}</Text>
            {turno ? <Text style={e.suave}>{turno.caja} · {turno.de ? `turno de ${turno.de}` : 'sin turno abierto'}</Text> : null}
          </View>
          <Pressable onPress={() => router.push('/notificaciones')} accessibilityRole="button"
            accessibilityLabel={`Notificaciones sin ver: ${avisos}`}
            style={({ pressed }) => [e.campana, pressed && { opacity: 0.8 }]}>
            <Text style={e.campanaTexto}>Avisos</Text>
            {avisos > 0 && (
              <View style={e.globo}><Text style={e.globoTexto}>{avisos > 99 ? '99+' : avisos}</Text></View>
            )}
          </Pressable>
          {puede('manuales.ver') && <Boton titulo="Manuales" variante="contorno" chico onPress={() => router.push('/manuales' as Href)} />}
          <Boton titulo="Caja" variante="contorno" chico onPress={() => router.push('/caja')} />
          <Boton titulo={usuario?.tiene_pin ? 'Mi PIN' : 'Crear PIN'} variante="contorno" chico onPress={() => setMiPin(true)} />
          <BotonBloquear />
          <Boton titulo="Salir" variante="neutro" chico onPress={() => setSaliendo(true)} />
        </View>

        {sinTurno && (
          <View style={e.aviso}>
            <View style={{ flex: 1 }}>
              <Text style={e.avisoTitulo}>Abre tu turno para empezar</Text>
              <Text style={e.avisoTexto}>
                {cajaId ? '' : 'Elige la caja de esta tablet. '}Todo lo que se venda, cobre o registre queda a nombre de quien abre el turno.
              </Text>
            </View>
            {puede('caja.abrir') && <Boton titulo="Abrir turno" variante="exito" onPress={() => router.push('/caja')} />}
          </View>
        )}

        {turnoAjeno && (
          <View style={[e.aviso, e.avisoAjeno]}>
            <View style={{ flex: 1 }}>
              <Text style={[e.avisoTitulo, { color: '#991B1B' }]}>La caja tiene abierto el turno de {turno?.de}</Text>
              <Text style={[e.avisoTexto, { color: '#7F1D1D' }]}>
                Se fue sin cerrarlo. Para vender, primero ciérralo contando el efectivo y luego abre tu turno.
              </Text>
            </View>
            {puede('caja.cerrar') && <Boton titulo="Cerrar ese turno" variante="peligro" onPress={() => router.push('/turno')} />}
          </View>
        )}

        <View style={e.rejilla}>
          {visibles.map((m) => {
            const bloqueado = (sinTurno || turnoAjeno) && !m.sinTurno;
            return (
            <Pressable key={m.titulo} onPress={() => router.push(m.ruta)} disabled={bloqueado}
              style={({ pressed }) => [e.modulo, { width: ancho, borderTopColor: m.color, opacity: bloqueado ? 0.4 : pressed ? 0.85 : 1 }]}>
              <Text style={[e.moduloTitulo, { color: m.color }]}>{m.titulo}</Text>
              <Text style={e.suave}>{bloqueado ? (turnoAjeno ? 'Necesita tu propio turno' : 'Necesita un turno abierto') : m.detalle}</Text>
            </Pressable>
            );
          })}
        </View>

        <Text style={e.pie}>Para reportes con Excel o PDF y la auditoría, abre el sistema en el navegador de la tablet.</Text>
      </ScrollView>

      {/* Salir: si su turno sigue abierto se le recuerda cerrarlo, para no dejárselo al siguiente */}
      <Ventana visible={saliendo} onCerrar={() => setSaliendo(false)} ancho={520}
        titulo={turno?.mio ? 'Tu turno sigue abierto' : 'Cerrar sesión'}
        subtitulo={turno?.mio ? undefined : `¿Salir como ${usuario?.nombre}?`}
        pie={turno?.mio ? (
          <View style={{ flex: 1, gap: 10 }}>
            <Boton titulo="Cerrar mi turno" onPress={() => { setSaliendo(false); router.push('/turno'); }} />
            <Boton titulo="Salir sin cerrar" variante="contorno" onPress={salirYa} />
          </View>
        ) : (
          <Boton estilo={{ flex: 1 }} titulo="Salir" onPress={salirYa} />
        )}>
        {turno?.mio && (
          <Text style={e.avisoTexto}>
            Si sales sin cerrarlo, quien entre después tendrá que cerrarlo y contar tu efectivo antes de poder vender.
            Sal sin cerrar solo si vas a volver a entrar enseguida.
          </Text>
        )}
      </Ventana>
      <VentanaMiPin visible={miPin} onCerrar={() => setMiPin(false)} />
    </SafeAreaView>
  );
}

const e = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: C.fondo },
  contenido: { padding: 20, gap: 18, maxWidth: 1100, width: '100%', alignSelf: 'center' },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  marca: { fontSize: 14, fontWeight: '700', color: C.marca },
  hola: { fontSize: 26, fontWeight: '800', color: C.texto },
  suave: { fontSize: 14, color: C.suave },
  rejilla: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  modulo: { minHeight: 120, backgroundColor: '#fff', borderRadius: radio, borderTopWidth: 6, borderWidth: 1, borderColor: C.borde, padding: 18, gap: 6, justifyContent: 'center' },
  moduloTitulo: { fontSize: 21, fontWeight: '800' },
  aviso: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: radio, backgroundColor: C.marcaClaro, borderWidth: 1, borderColor: '#FCD34D' },
  avisoAjeno: { backgroundColor: '#FEE2E2', borderColor: '#FCA5A5' },
  avisoTitulo: { fontSize: 17, fontWeight: '800', color: C.marca },
  avisoTexto: { fontSize: 14, color: '#78350F' },
  campana: { height: 44, paddingHorizontal: 16, justifyContent: 'center', borderRadius: radio, backgroundColor: '#fff', borderWidth: 1, borderColor: '#D1D5DB' },
  campanaTexto: { fontSize: 15, fontWeight: '700', color: C.texto },
  globo: { position: 'absolute', top: -8, right: -8, minWidth: 24, height: 24, paddingHorizontal: 6, borderRadius: 12, backgroundColor: C.peligro, alignItems: 'center', justifyContent: 'center' },
  globoTexto: { color: '#fff', fontSize: 12, fontWeight: '800' },
  pie: { fontSize: 13, color: C.tenue, textAlign: 'center' },
});
