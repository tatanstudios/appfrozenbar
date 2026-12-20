// Cierre por correo: al cerrar el turno se envía el ticket de cierre a estos correos (si está encendido).
// Las secciones son independientes del ticket impreso. Lo ven el administrador y el mesero.
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { Boton, Campo } from '@/components/ui';
import { C, radio } from '@/constants/colores';
import { mensajeError } from '@/lib/api';
import { avisar } from '@/lib/aviso';
import * as op from '@/lib/operaciones';

const esCorreo = (c: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c);

export function CorreoCierre() {
  const [datos, setDatos] = useState<op.CorreoCierre | null>(null);
  const [nombres, setNombres] = useState<Record<string, string>>({});
  const [nuevo, setNuevo] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [probando, setProbando] = useState(false);

  const cargar = useCallback(() => {
    op.getCorreoCierre().then((r) => { setNombres(r.secciones); setDatos(r); })
      .catch((err) => avisar('No se pudo cargar', mensajeError(err)));
  }, []);
  useEffect(cargar, [cargar]);

  const guardar = async (cambio: Parameters<typeof op.guardarCorreoCierre>[0]) => {
    setGuardando(true);
    try {
      const r = await op.guardarCorreoCierre(cambio);
      setDatos(r);
      return true;
    } catch (err) {
      avisar('No se pudo guardar', mensajeError(err));
      return false;
    } finally {
      setGuardando(false);
    }
  };

  const agregar = async () => {
    if (!datos) return;
    const c = nuevo.trim().toLowerCase();
    if (!esCorreo(c)) return avisar('Correo no válido', 'Escribe un correo como nombre@ejemplo.com');
    if (datos.correos.includes(c)) return avisar('Ese correo ya está en la lista');
    if (await guardar({ correos: [...datos.correos, c] })) setNuevo('');
  };

  const probar = async () => {
    setProbando(true);
    try {
      const r = await op.probarCorreoCierre();
      avisar('Correo enviado', r.message);
    } catch (err) {
      avisar('No se pudo enviar', mensajeError(err));
    } finally {
      setProbando(false);
    }
  };

  if (!datos) return <Text style={[e.suave, { padding: 16 }]}>Cargando...</Text>;

  return (
    <ScrollView contentContainerStyle={e.contenido} keyboardShouldPersistTaps="handled">
      <View style={[e.bloque, e.fila, { borderBottomWidth: 0 }]}>
        <View style={{ flex: 1 }}>
          <Text style={e.texto}>{datos.activo ? 'Envío encendido' : 'Envío apagado'}</Text>
          <Text style={e.suave}>Al cerrar cada turno se envía el ticket de cierre a estos correos. También se cambia en Caja y turno.</Text>
        </View>
        <Switch value={datos.activo} disabled={guardando} onValueChange={(v) => { guardar({ activo: v }); }}
          trackColor={{ true: C.exito, false: '#D1D5DB' }} thumbColor="#fff" />
      </View>

      <Text style={e.titulo}>Correos</Text>
      <View style={[e.bloque, { paddingVertical: 12, gap: 10 }]}>
        <Campo etiqueta="Agregar correo" value={nuevo} onChangeText={setNuevo} keyboardType="email-address" autoCapitalize="none"
          placeholder="correo@ejemplo.com" onSubmitEditing={agregar} />
        <Boton titulo="Agregar" chico cargando={guardando} deshabilitado={!nuevo.trim()} onPress={agregar} />
        {datos.correos.length === 0 && <Text style={e.suave}>Todavía no hay correos.</Text>}
        {datos.correos.map((c) => (
          <View key={c} style={e.correo}>
            <Text style={[e.texto, { flex: 1 }]}>{c}</Text>
            <Pressable hitSlop={8} disabled={guardando} onPress={() => guardar({ correos: datos.correos.filter((x) => x !== c) })}>
              <Text style={e.quitar}>Quitar</Text>
            </Pressable>
          </View>
        ))}
        <Boton titulo="Enviar prueba (último cierre)" variante="contorno" chico cargando={probando}
          deshabilitado={datos.correos.length === 0} onPress={probar} />
      </View>

      <Text style={e.titulo}>Qué lleva el correo</Text>
      <Text style={e.suave}>Es independiente del ticket impreso: puedes mandar más o menos que lo que sale en papel.</Text>
      <View style={e.bloque}>
        {Object.entries(nombres).map(([clave, texto]) => (
          <View key={clave} style={e.fila}>
            <Text style={[e.texto, { flex: 1 }]}>{texto}</Text>
            <Switch value={!!datos.data[clave]} disabled={guardando} onValueChange={(v) => { guardar({ secciones: { [clave]: v } }); }}
              trackColor={{ true: C.exito, false: '#D1D5DB' }} thumbColor="#fff" />
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const e = StyleSheet.create({
  contenido: { padding: 12, gap: 10, maxWidth: 800, width: '100%', alignSelf: 'center' },
  bloque: { backgroundColor: '#fff', borderRadius: radio, borderWidth: 1, borderColor: C.borde, paddingHorizontal: 14 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderColor: C.borde },
  correo: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6, borderTopWidth: 1, borderColor: '#F3F4F6' },
  titulo: { fontSize: 17, fontWeight: '700', color: C.texto, marginTop: 6 },
  texto: { fontSize: 15, fontWeight: '600', color: C.texto },
  suave: { fontSize: 13, color: C.suave },
  quitar: { color: C.peligro, fontWeight: '600' },
});
