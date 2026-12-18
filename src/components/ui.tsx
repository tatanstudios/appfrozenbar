// Piezas de interfaz pensadas para el tacto (botones de al menos 48 px)
import { ReactNode, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, ScrollViewProps, StyleProp, StyleSheet,
  Text, TextInput, TextInputProps, View, ViewStyle,
} from 'react-native';

import { Notificaciones } from '@/components/notificaciones';
import { C, radio } from '@/constants/colores';

type Variante = 'primario' | 'exito' | 'peligro' | 'neutro' | 'contorno';

const VARIANTES: Record<Variante, { fondo: string; texto: string; borde?: string }> = {
  primario: { fondo: C.primario, texto: '#fff' },
  exito: { fondo: C.exito, texto: '#fff' },
  peligro: { fondo: C.peligro, texto: '#fff' },
  neutro: { fondo: '#E5E7EB', texto: C.texto },
  contorno: { fondo: '#fff', texto: C.texto, borde: '#D1D5DB' },
};

export function Boton({ titulo, onPress, variante = 'primario', deshabilitado, cargando, estilo, chico, ajustar }: {
  titulo: string; onPress: () => void; variante?: Variante; deshabilitado?: boolean; cargando?: boolean;
  estilo?: StyleProp<ViewStyle>; chico?: boolean;
  /** Una sola línea: el texto se achica si no cabe (botones lado a lado en pantallas chicas). */
  ajustar?: boolean;
}) {
  const v = VARIANTES[variante];
  const inactivo = deshabilitado || cargando;
  return (
    <Pressable
      onPress={onPress}
      disabled={inactivo}
      accessibilityRole="button"
      style={({ pressed }) => [
        s.boton,
        chico && s.botonChico,
        { backgroundColor: v.fondo, borderColor: v.borde ?? v.fondo, opacity: inactivo ? 0.45 : pressed ? 0.8 : 1 },
        estilo,
      ]}>
      {cargando
        ? <ActivityIndicator color={v.texto} />
        : <Text style={[s.botonTexto, chico && s.botonTextoChico, { color: v.texto }]}
            {...(ajustar ? { numberOfLines: 1, adjustsFontSizeToFit: true, minimumFontScale: 0.75 } : {})}>{titulo}</Text>}
    </Pressable>
  );
}

export function Campo({ etiqueta, ...props }: TextInputProps & { etiqueta?: string }) {
  // Contraseñas y PIN: el ojito deja ver lo escrito
  const [visible, setVisible] = useState(false);
  const oculto = !!props.secureTextEntry;
  return (
    <View style={{ gap: 6 }}>
      {etiqueta && <Text style={s.etiqueta}>{etiqueta}</Text>}
      {oculto ? (
        <View style={{ justifyContent: 'center' }}>
          <TextInput placeholderTextColor={C.tenue} {...props} secureTextEntry={!visible} style={[s.campo, props.style, { paddingRight: 54 }]} />
          <Pressable onPress={() => setVisible((v) => !v)} hitSlop={6} style={s.ojo}
            accessibilityRole="button" accessibilityLabel={visible ? 'Ocultar' : 'Mostrar'}>
            <Ojo tachado={!visible} />
          </Pressable>
        </View>
      ) : (
        <TextInput placeholderTextColor={C.tenue} {...props} style={[s.campo, props.style]} />
      )}
    </View>
  );
}

/** Ojo dibujado con vistas (sin fuentes de iconos): tachado cuando lo escrito está oculto. */
function Ojo({ tachado }: { tachado: boolean }) {
  return (
    <View style={s.ojoContorno}>
      <View style={s.ojoPupila} />
      {tachado && <View style={s.ojoRaya} />}
    </View>
  );
}

/**
 * Alto del teclado en Android. Dentro de un Modal la pantalla no se encoge al abrir el teclado,
 * así que la ventana sube a mano con este alto (en iOS lo hace KeyboardAvoidingView).
 */
function useTecladoAndroid() {
  const [alto, setAlto] = useState(0);
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const abre = Keyboard.addListener('keyboardDidShow', (ev) => setAlto(ev.endCoordinates.height));
    const cierra = Keyboard.addListener('keyboardDidHide', () => setAlto(0));
    return () => { abre.remove(); cierra.remove(); };
  }, []);
  return alto;
}

/**
 * Pantalla con scroll que no queda tapada por el teclado: deja espacio abajo con el alto
 * del teclado y sube el campo que se está escribiendo hasta que se vea.
 */
export function ScrollConTeclado({ children, contentContainerStyle, onScroll, ...props }: ScrollViewProps) {
  const ref = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const desplazado = useRef(0);
  const [alto, setAlto] = useState(0);

  useEffect(() => {
    const mostrar = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const ocultar = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const abre = Keyboard.addListener(mostrar, (ev) => {
      setAlto(ev.endCoordinates.height);
      const arribaDelTeclado = ev.endCoordinates.screenY;
      // Espera a que se agregue el espacio y luego sube el campo enfocado si quedó debajo del teclado
      setTimeout(() => {
        const campo = TextInput.State.currentlyFocusedInput() as unknown as { measureInWindow: (cb: (x: number, y: number, w: number, h: number) => void) => void } | null;
        campo?.measureInWindow((_x, y, _w, h) => {
          const sobra = y + h + 24 - arribaDelTeclado;
          if (sobra > 0) ref.current?.scrollTo({ y: desplazado.current + sobra, animated: true });
        });
      }, 120);
    });
    const cierra = Keyboard.addListener(ocultar, () => setAlto(0));
    return () => { abre.remove(); cierra.remove(); };
  }, []);

  return (
    <ScrollView ref={ref} keyboardShouldPersistTaps="handled" scrollEventThrottle={16} {...props}
      onScroll={(ev) => { desplazado.current = ev.nativeEvent.contentOffset.y; onScroll?.(ev); }}
      contentContainerStyle={[contentContainerStyle, alto > 0 && { paddingBottom: alto + 24 }]}>
      {children}
    </ScrollView>
  );
}

/** Ventana centrada sobre la pantalla. */
export function Ventana({ visible, titulo, subtitulo, onCerrar, children, ancho = 520, pie, cerrarAfuera = true }: {
  visible: boolean; titulo: string; subtitulo?: string; onCerrar: () => void; children: ReactNode; ancho?: number; pie?: ReactNode;
  /** false: ni tocar afuera ni el botón atrás de Android la cierran (solo la ✕), para no perder lo que se eligió. */
  cerrarAfuera?: boolean;
}) {
  const teclado = useTecladoAndroid();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={cerrarAfuera ? onCerrar : () => {}} supportedOrientations={['portrait', 'landscape']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[s.velo, teclado > 0 && { paddingBottom: teclado + 8 }]}>
        {cerrarAfuera && <Pressable style={StyleSheet.absoluteFill} onPress={onCerrar} accessibilityLabel="Cerrar" />}
        <View style={[s.ventana, { maxWidth: ancho }]}>
          <View style={s.ventanaCabecera}>
            <View style={{ flex: 1 }}>
              <Text style={s.ventanaTitulo}>{titulo}</Text>
              {subtitulo && <Text style={s.suave}>{subtitulo}</Text>}
            </View>
            <Pressable onPress={onCerrar} hitSlop={12} accessibilityLabel="Cerrar"><Text style={s.cerrar}>✕</Text></Pressable>
          </View>
          <ScrollView contentContainerStyle={{ gap: 12 }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
          {pie && <View style={s.ventanaPie}>{pie}</View>}
        </View>
        <Notificaciones />
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** Teclado numérico táctil (montos, cantidades). */
export function Teclado({ onTecla, conPunto }: { onTecla: (t: string) => void; conPunto?: boolean }) {
  const teclas = ['1', '2', '3', '4', '5', '6', '7', '8', '9', conPunto ? '.' : '', '0', '⌫'];
  return (
    <View style={s.teclado}>
      {teclas.map((t, i) => (
        <Pressable key={i} disabled={!t} onPress={() => onTecla(t)}
          style={({ pressed }) => [s.tecla, !t && { opacity: 0 }, pressed && { backgroundColor: '#E5E7EB' }]}>
          <Text style={s.teclaTexto}>{t}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Etiqueta({ texto, fondo, color }: { texto: string; fondo: string; color: string }) {
  return <Text style={[s.etiquetaEstado, { backgroundColor: fondo, color }]}>{texto}</Text>;
}

export function Cargando() {
  return <View style={s.centro}><ActivityIndicator size="large" color={C.primario} /></View>;
}

export const s = StyleSheet.create({
  boton: { minHeight: 52, borderRadius: radio, borderWidth: 1, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  botonChico: { minHeight: 44, paddingHorizontal: 12 },
  botonTexto: { fontSize: 16, fontWeight: '700' },
  botonTextoChico: { fontSize: 14, fontWeight: '600' },
  etiqueta: { fontSize: 14, fontWeight: '600', color: '#374151' },
  ojo: { position: 'absolute', right: 0, top: 0, bottom: 0, width: 50, alignItems: 'center', justifyContent: 'center' },
  ojoContorno: { width: 24, height: 15, borderRadius: 12, borderWidth: 2, borderColor: C.suave, alignItems: 'center', justifyContent: 'center' },
  ojoPupila: { width: 7, height: 7, borderRadius: 4, backgroundColor: C.suave },
  ojoRaya: { position: 'absolute', width: 28, height: 2, borderRadius: 1, backgroundColor: C.suave, transform: [{ rotate: '-35deg' }] },
  campo: { minHeight: 50, borderWidth: 1, borderColor: '#D1D5DB', borderRadius: radio, paddingHorizontal: 14, fontSize: 16, color: C.texto, backgroundColor: '#fff' },
  velo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', padding: 16 },
  ventana: { width: '100%', maxHeight: '92%', backgroundColor: '#fff', borderRadius: 18, padding: 20, gap: 14 },
  ventanaCabecera: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  ventanaTitulo: { fontSize: 20, fontWeight: '700', color: C.texto },
  ventanaPie: { flexDirection: 'row', gap: 10 },
  cerrar: { fontSize: 22, color: C.suave, padding: 4 },
  suave: { color: C.suave, fontSize: 14 },
  error: { color: C.peligro, fontSize: 14, textAlign: 'center' },
  teclado: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  tecla: { width: '30%', height: 60, borderRadius: radio, backgroundColor: '#F9FAFB', borderWidth: 1, borderColor: C.borde, alignItems: 'center', justifyContent: 'center' },
  teclaTexto: { fontSize: 24, fontWeight: '600', color: C.texto },
  etiquetaEstado: { fontSize: 12, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, overflow: 'hidden', alignSelf: 'flex-start' },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
