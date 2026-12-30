"""Render score.mjs through Chromium's Web Audio engine. Run with an output WAV path."""

import argparse
import base64
from pathlib import Path
import shutil
import wave

from playwright.sync_api import sync_playwright


def bake(output):
    score = Path(__file__).with_name("score.mjs").read_text(encoding="utf-8")
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=shutil.which("chromium"))
        pcm = browser.new_page().evaluate("""
            async source => {
              const url = URL.createObjectURL(new Blob([source], {type:'text/javascript'}))
              const {schedule} = await import(url)
              const ctx = new OfflineAudioContext(2, 16 * 48000, 48000)
              schedule(ctx, ctx.destination, 0)
              const audio = await ctx.startRendering()
              const bytes = new Uint8Array(audio.length * 4)
              const view = new DataView(bytes.buffer)
              for (let ch = 0; ch < 2; ch++) {
                const samples = audio.getChannelData(ch)
                for (let i = 0; i < samples.length; i++) {
                  const x = samples[i]
                  if (!Number.isFinite(x) || Math.abs(x) > 1) throw Error('Invalid sample at ' + i)
                  view.setInt16(i * 4 + ch * 2, Math.round(x * 32767), true)
                }
              }
              let data = ''
              for (let i = 0; i < bytes.length; i += 16384)
                data += String.fromCharCode(...bytes.subarray(i, i + 16384))
              return btoa(data)
            }
        """, score)
        browser.close()
    with wave.open(str(output), "wb") as wav:
        wav.setparams((2, 2, 48000, 0, "NONE", "not compressed"))
        wav.writeframes(base64.b64decode(pcm))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    bake(parser.parse_args().output)
