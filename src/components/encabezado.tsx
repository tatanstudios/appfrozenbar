import { router } from 'expo-router';
import { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { BotonBloquear } from '@/components/bloqueo';
import { EstadoConexion } from '@/components/estadoConexion';
import { Boton } from '@/components/ui';
import { C } from '@/constants/colores';

// Por debajo de este ancho (teléfono) las acciones bajan a una segunda fila que se desliza
export const ANCHO_TELEFONO = 640;

/** Barra superior de cada módulo: volver, título y acciones a la derecha. */
export function Encabezado({ titulo, subtitulo, derecha, volverA = '/inicio' }: {
  titulo: string; subtitulo?: string; derecha?: ReactNode; volverA?: '/inicio' | '/mesas' | null;
}) {
  const { width } = useWindowDimensions();
  const telefono = width < ANCHO_TELEFONO;
  const volver = () => (router.canGoBack() ? router.back() : volverA && router.replace(volverA));
  return (
    <View style={e.contenedor}>
      <View style={e.barra}>
        {volverA !== null && <Boton titulo="‹" variante="contorno" chico onPress={volver} estilo={{ minWidth: 48 }} />}
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={[e.titulo, telefono && { fontSize: 18 }]} numberOfLines={1}>{titulo}</Text>
          {subtitulo ? <Text style={e.subtitulo} numberOfLines={1}>{subtitulo}</Text> : null}
        </View>
        <EstadoConexion />
        {!telefono && derecha}
        <BotonBloquear />
      </View>
      {telefono && derecha ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={e.acciones}>
          {derecha}
        </ScrollView>
      ) : null}
    </View>
  );
}

const e = StyleSheet.create({
  contenedor: { backgroundColor: '#fff', borderBottomWidth: 1, borderColor: C.borde },
  barra: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10 },
  acciones: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingBottom: 10 },
  titulo: { fontSize: 20, fontWeight: '800', color: C.texto },
  subtitulo: { fontSize: 13, color: C.suave },
});
