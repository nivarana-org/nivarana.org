"use client";

import { useCallback, useEffect, useRef } from "react";

type AudioContextConstructor = typeof AudioContext;

const getAudioContextConstructor = (): AudioContextConstructor | null => {
    if (typeof window === "undefined") {
        return null;
    }

    return (
        window.AudioContext ??
        (
            window as Window & {
                webkitAudioContext?: AudioContextConstructor;
            }
        ).webkitAudioContext ??
        null
    );
};

/**
 * A small, self-contained paper rustle. Generating it with the Web Audio API
 * keeps the reader free of an extra audio asset and lets us play it the moment
 * a page actually starts turning.
 */
export default function usePageTurnSound(muted: boolean) {
    const contextRef = useRef<AudioContext | null>(null);

    useEffect(() => {
        return () => {
            const context = contextRef.current;
            contextRef.current = null;
            if (context && context.state !== "closed") {
                void context.close();
            }
        };
    }, []);

    return useCallback(() => {
        if (muted) {
            return;
        }

        const AudioContextClass = getAudioContextConstructor();
        if (!AudioContextClass) {
            return;
        }

        try {
            let context = contextRef.current;
            if (!context || context.state === "closed") {
                context = new AudioContextClass();
                contextRef.current = context;
            }
            if (context.state === "suspended") {
                void context.resume();
            }

            const now = context.currentTime;
            const duration = 0.42;
            const sampleRate = context.sampleRate;
            const buffer = context.createBuffer(
                1,
                Math.max(1, Math.floor(sampleRate * duration)),
                sampleRate,
            );
            const channel = buffer.getChannelData(0);

            let previous = 0;
            for (let index = 0; index < channel.length; index += 1) {
                const time = index / sampleRate;
                const noise = Math.random() * 2 - 1;
                previous = previous * 0.7 + noise * 0.3;
                const envelope =
                    Math.exp(-time * 11) * (1 - Math.exp(-time * 180));
                channel[index] = previous * envelope;
            }

            const source = context.createBufferSource();
            source.buffer = buffer;

            const filter = context.createBiquadFilter();
            filter.type = "bandpass";
            filter.frequency.setValueAtTime(1600, now);
            filter.frequency.exponentialRampToValueAtTime(680, now + duration);
            filter.Q.setValueAtTime(0.7, now);

            const gain = context.createGain();
            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.exponentialRampToValueAtTime(0.16, now + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

            source.connect(filter);
            filter.connect(gain);
            gain.connect(context.destination);
            source.start(now);
            source.stop(now + duration);
        } catch {
            // Audio is a nice-to-have; never let it break the reader.
        }
    }, [muted]);
}
