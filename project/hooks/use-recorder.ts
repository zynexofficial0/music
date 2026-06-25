import { useRef, useState, useCallback } from 'react';
import { useStudioStore } from '@/lib/studio/store';
import { makeBufferKey, setBuffer } from '@/lib/audio/engine';
import { uid } from '@/lib/project/storage';
import { AudioClip } from '@/types/studio';
import { toast } from 'sonner';

export function useRecorder() {
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const startTimeRef = useRef<number>(0);

  const startRecording = useCallback(async () => {
    const state = useStudioStore.getState();
    const armedTrack = state.project.tracks.find((t) => t.armed);
    if (!armedTrack) {
      toast.error('Arm a track first (press R on a track header)');
      return false;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const mr = new MediaRecorder(stream);
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      mr.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const arrayBuffer = await blob.arrayBuffer();
        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const buffer = await audioCtx.decodeAudioData(arrayBuffer);
        const key = makeBufferKey();
        setBuffer(key, buffer);

        // compute peaks
        const channel = buffer.getChannelData(0);
        const peaks: number[] = [];
        const blockSize = Math.floor(channel.length / 200);
        for (let i = 0; i < 200; i++) {
          const start = i * blockSize;
          let max = 0;
          for (let j = 0; j < blockSize; j++) {
            const v = Math.abs(channel[start + j] || 0);
            if (v > max) max = v;
          }
          peaks.push(max);
        }

        const clip: AudioClip = {
          id: uid(),
          fileName: `Recording ${new Date().toLocaleTimeString()}`,
          startTime: useStudioStore.getState().currentTime,
          duration: buffer.duration,
          trimStart: 0,
          trimEnd: 0,
          bufferKey: key,
          peaks,
        };

        useStudioStore.getState().addClipToTrack(armedTrack.id, clip);
        toast.success(`Recording added to ${armedTrack.name}`);
      };
      mr.start();
      startTimeRef.current = Date.now();
      mediaRecorderRef.current = mr;
      setIsRecording(true);
      useStudioStore.getState().setRecording(true);
      toast.success('Recording started');
      return true;
    } catch (err) {
      console.error(err);
      toast.error('Microphone access denied or unavailable');
      return false;
    }
  }, []);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setIsRecording(false);
    useStudioStore.getState().setRecording(false);
  }, []);

  return { isRecording, startRecording, stopRecording };
}
