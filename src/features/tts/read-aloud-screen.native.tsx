import {
  getRecordingPermissionsAsync, RecordingPresets, requestRecordingPermissionsAsync,
  setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, useAudioRecorder,
} from 'expo-audio';
import { File } from 'expo-file-system';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Switch, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { LearnerBack } from '@/components/ui/learner-detail';
import { LearnerCanvas, LearnerControl, LearnerHeading, LearnerPanel, LearnerSectionHeading, useLearnerPalette } from '@/components/ui/learner-glass';
import type { AiFile, TtsVoice, TtsVoices } from '@/integrations/ai/ai-client';

import { describeTtsError, MAX_REFERENCE_SECONDS, requireTtsClient, SPEEDS } from './tts-service';

const DEFAULT_MAX_CHARS = 400;

export default function ReadAloudScreen() {
  const palette = useLearnerPalette();
  const [voices, setVoices] = useState<TtsVoice[]>([]);
  const [maxChars, setMaxChars] = useState(DEFAULT_MAX_CHARS);
  const [maxVoices, setMaxVoices] = useState(5);
  const [cloneAvailable, setCloneAvailable] = useState(false);
  const [voiceId, setVoiceId] = useState<string>();
  const [text, setText] = useState('');
  const [speed, setSpeed] = useState<number>(1.0);
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [duration, setDuration] = useState<number | null>(null);
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);
  const request = useRef<AbortController | null>(null);

  const applyVoices = useCallback((data: TtsVoices) => {
    setVoices(data.voices);
    setMaxChars(data.maxChars);
    setMaxVoices(data.maxVoices);
    setCloneAvailable(data.cloneAvailable);
    setVoiceId((current) => current && data.voices.some((v) => v.id === current) ? current
      : (data.voices.find((v) => v.favorite) ?? data.voices[0])?.id);
    setLoadError('');
  }, []);

  const loadVoices = useCallback(async () => {
    try {
      applyVoices(await (await requireTtsClient()).ttsVoices());
    } catch (error) {
      setLoadError(describeTtsError(error, 'Không tải được danh sách giọng đọc.'));
    }
  }, [applyVoices]);

  useEffect(() => {
    let live = true;
    requireTtsClient().then((client) => client.ttsVoices()).then(
      (data) => { if (live) applyVoices(data); },
      (error) => { if (live) setLoadError(describeTtsError(error, 'Không tải được danh sách giọng đọc.')); },
    );
    return () => { live = false; };
  }, [applyVoices]);
  useEffect(() => () => { request.current?.abort(); }, []);

  const selected = voices.find((v) => v.id === voiceId);
  const ordered = [...voices].sort((a, b) => Number(b.favorite) - Number(a.favorite));
  const trimmed = text.trim();

  const generate = async () => {
    if (!trimmed || !voiceId || busy) return;
    player.pause();
    setBusy(true);
    setMessage(selected?.kind === 'clone' ? 'Giọng nhân bản có thể mất vài chục giây cho lần đầu.' : '');
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    try {
      const client = await requireTtsClient();
      const result = await client.ttsSynthesize({ text: trimmed, voiceId, speed }, { signal: controller.signal });
      player.replace(await client.ttsAudioSource(result.audioPath));
      player.play();
      setDuration(result.durationSeconds);
      setMessage('');
    } catch (error) {
      if (!controller.signal.aborted) setMessage(describeTtsError(error, 'Không tạo được âm thanh.'));
    } finally {
      setBusy(false);
    }
  };

  const toggleFavorite = async (voice: TtsVoice) => {
    try {
      const client = await requireTtsClient();
      await client.ttsFavorite(voice.id, !voice.favorite);
      await loadVoices();
    } catch (error) {
      setMessage(describeTtsError(error, 'Không cập nhật được giọng yêu thích.'));
    }
  };

  const remove = async (voice: TtsVoice) => {
    try {
      const client = await requireTtsClient();
      await client.ttsDeleteVoice(voice.id);
      if (voiceId === voice.id) setVoiceId(undefined);
      await loadVoices();
    } catch (error) {
      setMessage(describeTtsError(error, 'Không xoá được giọng.'));
    }
  };

  return (
    <LearnerCanvas>
      <LearnerBack href="/practice" label="Luyện tập" />
      <LearnerHeading title="Đọc văn bản" description="Dán đoạn văn tiếng Nhật, chọn giọng yêu thích rồi nghe." />

      <LearnerPanel style={styles.panel}>
        <TextInput
          multiline
          value={text}
          onChangeText={setText}
          maxLength={maxChars}
          placeholder="日本語の文章をここに貼り付けてください"
          placeholderTextColor={palette.dark ? '#94A3B8' : '#64748B'}
          style={[styles.input, { color: palette.text }]}
          textAlignVertical="top"
        />
        <ThemedText type="small" themeColor="textSecondary" style={styles.counter}>{text.length}/{maxChars}</ThemedText>
      </LearnerPanel>

      <LearnerSectionHeading title="Giọng đọc" />
      {loadError ? (
        <LearnerPanel style={styles.panel}>
          <ThemedText style={{ color: palette.danger }}>{loadError}</ThemedText>
          <LearnerControl label="Thử lại" onPress={() => void loadVoices()} />
        </LearnerPanel>
      ) : (
        <View style={styles.list}>
          {ordered.map((voice) => (
            <VoiceRow key={voice.id} voice={voice} active={voice.id === voiceId}
              onSelect={() => setVoiceId(voice.id)} onFavorite={() => void toggleFavorite(voice)}
              onDelete={voice.kind === 'clone' ? () => Alert.alert('Xoá giọng?', `Giọng “${voice.name}” sẽ bị xoá vĩnh viễn.`, [
                { text: 'Huỷ', style: 'cancel' },
                { text: 'Xoá', style: 'destructive', onPress: () => void remove(voice) },
              ]) : undefined} />
          ))}
          {!voices.length && <ActivityIndicator />}
        </View>
      )}
      {selected?.credit && <ThemedText type="small" themeColor="textSecondary">Giọng đọc: {selected.credit}</ThemedText>}

      <LearnerSectionHeading title="Tốc độ" />
      <View style={styles.row}>
        {SPEEDS.map((value) => (
          <LearnerControl key={value} label={`${value.toFixed(1)}×`} selected={speed === value} onPress={() => setSpeed(value)} />
        ))}
      </View>

      <LearnerControl tone="primary" label={busy ? 'Đang tạo âm thanh…' : 'Tạo & nghe'}
        disabled={busy || !trimmed || !voiceId} onPress={() => void generate()} />
      {busy && <ActivityIndicator />}
      {!!message && <ThemedText type="small" themeColor="textSecondary">{message}</ThemedText>}

      {duration !== null && (
        <LearnerPanel style={styles.panel}>
          <ThemedText type="smallBold">{status.playing ? 'Đang phát…' : 'Đã sẵn sàng'} · {duration.toFixed(1)} giây</ThemedText>
          <View style={styles.row}>
            <LearnerControl label={status.playing ? 'Tạm dừng' : 'Phát'}
              onPress={() => { if (status.playing) player.pause(); else { if (status.didJustFinish || status.currentTime >= status.duration - 0.1) void player.seekTo(0); player.play(); } }} />
            <LearnerControl label="Phát lại" onPress={() => { void player.seekTo(0); player.play(); }} />
          </View>
        </LearnerPanel>
      )}

      <LearnerSectionHeading title="Giọng của tôi" />
      {cloneAvailable ? (
        <CloneRecorder
          full={voices.filter((v) => v.kind === 'clone').length >= maxVoices}
          onCreated={async (voice) => { await loadVoices(); setVoiceId(voice.id); }}
        />
      ) : (
        <ThemedText type="small" themeColor="textSecondary">Máy chủ chưa bật tính năng nhân bản giọng.</ThemedText>
      )}
    </LearnerCanvas>
  );
}

function VoiceRow({ voice, active, onSelect, onFavorite, onDelete }: {
  voice: TtsVoice; active: boolean; onSelect: () => void; onFavorite: () => void; onDelete?: () => void;
}) {
  const palette = useLearnerPalette();
  return (
    <LearnerPanel style={[styles.voice, active && { borderColor: palette.accentText }]}>
      <Pressable accessibilityRole="button" accessibilityState={{ selected: active }} onPress={onSelect} style={styles.voiceMain}>
        <ThemedText type="smallBold">{voice.name}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">{voice.kind === 'clone' ? 'Giọng của bạn' : 'Giọng có sẵn'}</ThemedText>
      </Pressable>
      <LearnerControl label={voice.favorite ? '★' : '☆'} selected={voice.favorite} onPress={onFavorite}
        accessibilityLabel={voice.favorite ? 'Bỏ yêu thích' : 'Yêu thích'} />
      {onDelete && <LearnerControl label="Xoá" tone="danger" onPress={onDelete} />}
    </LearnerPanel>
  );
}

function CloneRecorder({ full, onCreated }: { full: boolean; onCreated: (voice: TtsVoice) => Promise<void> }) {
  const palette = useLearnerPalette();
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [recording, setRecording] = useState(false);
  const [clip, setClip] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [consent, setConsent] = useState(false);
  const [referenceText, setReferenceText] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
    setAudioModeAsync({ allowsRecording: false }).catch(() => undefined);
  }, []);

  const stop = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    setRecording(false);
    try {
      await recorder.stop();
      setClip(recorder.uri);
    } finally {
      await setAudioModeAsync({ allowsRecording: false }).catch(() => undefined);
    }
  }, [recorder]);

  const start = async () => {
    setMessage('');
    const permission = await getRecordingPermissionsAsync();
    if (!permission.granted && !(await requestRecordingPermissionsAsync()).granted) {
      setMessage('Cần quyền micro để ghi giọng mẫu.');
      return;
    }
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    try {
      await recorder.prepareToRecordAsync();
      recorder.record();
      setClip(null);
      setRecording(true);
      timer.current = setTimeout(() => void stop(), MAX_REFERENCE_SECONDS * 1000);
    } catch {
      await setAudioModeAsync({ allowsRecording: false }).catch(() => undefined);
      setMessage('Không bắt đầu ghi âm được.');
    }
  };

  const save = async () => {
    if (!clip || !name.trim() || !consent || busy) return;
    setBusy(true);
    setMessage('Đang tạo giọng, lần đầu có thể mất khoảng 1 phút…');
    try {
      const client = await requireTtsClient();
      const voice = await client.ttsCreateVoice(new File(clip) as unknown as AiFile,
        { name: name.trim(), consent, referenceText: referenceText.trim() || undefined });
      try { new File(clip).delete(); } catch { /* cache may be evicted */ }
      setClip(null); setName(''); setConsent(false); setReferenceText(''); setMessage('Đã lưu giọng của bạn.');
      await onCreated(voice);
    } catch (error) {
      setMessage(describeTtsError(error, 'Không lưu được giọng.'));
    } finally {
      setBusy(false);
    }
  };

  const field = [styles.field, { color: palette.text, borderColor: palette.border }];
  return (
    <LearnerPanel style={styles.panel}>
      <ThemedText type="small" themeColor="textSecondary">
        Ghi 3–{MAX_REFERENCE_SECONDS} giây giọng của chính bạn (nói rõ, nơi yên tĩnh). Chỉ nhân bản giọng của bạn hoặc giọng bạn được phép dùng.
      </ThemedText>
      {full ? <ThemedText type="small" style={{ color: palette.danger }}>Đã đạt số giọng tối đa — hãy xoá bớt một giọng.</ThemedText> : (
        <>
          <LearnerControl label={recording ? 'Dừng ghi' : clip ? 'Ghi lại' : 'Bắt đầu ghi'} tone={recording ? 'danger' : 'neutral'}
            disabled={busy} onPress={() => void (recording ? stop() : start())} />
          {clip && !recording && (
            <>
              <TextInput value={name} onChangeText={setName} placeholder="Tên giọng" maxLength={40}
                placeholderTextColor={palette.dark ? '#94A3B8' : '#64748B'} style={field} />
              <TextInput value={referenceText} onChangeText={setReferenceText} multiline
                placeholder="Nội dung bạn đã nói (không bắt buộc, để trống sẽ tự nhận dạng)"
                placeholderTextColor={palette.dark ? '#94A3B8' : '#64748B'} style={field} />
              <View style={styles.consent}>
                <Switch value={consent} onValueChange={setConsent} />
                <ThemedText type="small" style={styles.consentText}>Tôi xác nhận đây là giọng của tôi hoặc tôi được phép dùng.</ThemedText>
              </View>
              <LearnerControl tone="primary" label={busy ? 'Đang lưu…' : 'Lưu giọng'} disabled={busy || !name.trim() || !consent}
                onPress={() => void save()} />
            </>
          )}
        </>
      )}
      {busy && <ActivityIndicator />}
      {!!message && <ThemedText type="small" themeColor="textSecondary">{message}</ThemedText>}
    </LearnerPanel>
  );
}

const styles = StyleSheet.create({
  panel: { gap: 10, padding: 14 },
  input: { minHeight: 140, fontSize: 18, lineHeight: 28 },
  counter: { textAlign: 'right' },
  list: { gap: 8 },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  voice: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12 },
  voiceMain: { flex: 1, gap: 2 },
  field: { borderWidth: 1, borderRadius: 12, padding: 10, fontSize: 16, minHeight: 44 },
  consent: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  consentText: { flex: 1 },
});
