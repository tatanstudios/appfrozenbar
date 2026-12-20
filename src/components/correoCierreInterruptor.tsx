// Interruptor de Caja y turno: enciende o apaga el envío del cierre por correo (permiso caja.correo_cierre)
import { Href, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { C, radio } from '@/constants/colores';
import { mensajeError } from '@/lib/api';
import { avisar } from '@/lib/aviso';
import * as op from '@/lib/operaciones';

export function CorreoCierreInterruptor() {
  const [activo, setActivo] = useState<boolean | null>(null);
  const [correos, setCorreos] = useState(0);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    op.getCorreoCierre().then((r) => { setActivo(r.activo); setCorreos(r.correos.length); }).catch(() => setActivo(null));
  }, []);

  if (activo === null) return null;

  const cambiar = async (v: boolean) => {
    setGuardando(true);
    try {
      const r = await op.guardarCorreoCierre({ activo: v });
      setActivo(r.activo);
      setCorreos(r.correos.length);
    } catch (err) {
      avisar('No se pudo cambiar', mensajeError(err));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <View style={e.caja}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={e.titulo}>Enviar el cierre por correo</Text>
        <Text style={e.suave}>
          {correos ? `Al cerrar el turno se envía a ${correos} correo${correos === 1 ? '' : 's'}.` : 'No hay correos configurados.'}
        </Text>
        <Pressable hitSlop={6} onPress={() => router.push('/ajustes' as Href)}><Text style={e.enlace}>Configurar en Ajustes › Cierre por correo</Text></Pressable>
      </View>
      <Switch value={activo} disabled={guardando} onValueChange={cambiar} trackColor={{ true: C.exito, false: '#D1D5DB' }} thumbColor="#fff" />
    </View>
  );
}

const e = StyleSheet.create({
  caja: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, backgroundColor: '#fff', borderRadius: radio, borderWidth: 1, borderColor: C.borde },
  titulo: { fontSize: 16, fontWeight: '700', color: C.texto },
  suave: { fontSize: 13, color: C.suave },
  enlace: { fontSize: 13, color: C.primario, fontWeight: '600' },
});
