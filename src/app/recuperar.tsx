import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Boton, Campo } from '@/components/ui';
import { C } from '@/constants/colores';
import { api, mensajeError } from '@/lib/api';

// ¿Olvidaste tu contraseña? Pide al servidor el correo de recuperación (el mismo que usa la web).
// El enlace del correo abre la página web para escribir la contraseña nueva.
export default function Recuperar() {
  const [email, setEmail] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const [enviado, setEnviado] = useState('');

  const enviar = async () => {
    const correo = email.trim();
    if (!correo) return setError('Escribe tu correo');
    setEnviando(true);
    setError('');
    try {
      const r = await api.post<{ message?: string }>('/admin/enviar/correo/password', { email: correo }, 30000);
      setEnviado(r?.message || 'Se envió el enlace de recuperación al correo.');
    } catch (err) {
      setError(mensajeError(err, 'No se pudo enviar el correo. Intenta más tarde.'));
    } finally {
      setEnviando(false);
    }
  };

  const volver = () => (router.canGoBack() ? router.back() : router.replace('/login'));

  return (
    <SafeAreaView style={e.pantalla}>
      <Image source={require('../../assets/images/logo-negocio.png')} style={e.logo} resizeMode="contain"
        accessibilityLabel="The Frozen Bar" />
      <View style={e.tarjeta}>
        <Text style={e.titulo}>¿Olvidaste tu contraseña?</Text>
        <Text style={e.sub}>Escribe tu correo y te enviaremos un enlace para restablecerla.</Text>
        {enviado ? (
          <View style={e.exito}>
            <Text style={e.exitoTitulo}>Revisa tu correo</Text>
            <Text style={e.exitoTexto}>{enviado} Abre el enlace y escribe tu contraseña nueva; después vuelve aquí para entrar.</Text>
          </View>
        ) : (
          <>
            <Campo etiqueta="Correo" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false}
              keyboardType="email-address" textContentType="emailAddress" onSubmitEditing={enviar} />
            {error ? <Text style={e.error}>{error}</Text> : null}
            <Boton titulo="Enviar enlace" onPress={enviar} cargando={enviando} />
          </>
        )}
        <Pressable onPress={volver} hitSlop={8}>
          <Text style={e.enlace}>← Volver a iniciar sesión</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const e = StyleSheet.create({
  pantalla: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: C.marca },
  tarjeta: { width: '100%', maxWidth: 420, backgroundColor: '#fff', borderRadius: 20, padding: 24, gap: 14 },
  logo: { width: 300, height: 300, maxWidth: '90%', marginTop: -80, marginBottom: -70 },
  titulo: { fontSize: 24, fontWeight: '700', color: C.marca, textAlign: 'center' },
  sub: { fontSize: 15, color: C.suave, textAlign: 'center' },
  enlace: { color: C.primario, fontSize: 13, textAlign: 'center' },
  error: { color: C.peligro, fontSize: 14, textAlign: 'center' },
  exito: { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0', borderWidth: 1, borderRadius: 14, padding: 16, gap: 4 },
  exitoTitulo: { fontSize: 16, fontWeight: '700', color: '#065F46' },
  exitoTexto: { fontSize: 14, color: '#047857' },
});
