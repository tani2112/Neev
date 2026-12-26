#!/bin/bash
set -eu
# Run at repository root. OIDN is the path to Intel Open Image Denoise's CLI.
FINAL=1 blender -b -t 2 --python-exit-code 1 -P art/courtyard.py
convert ../scratch/lighting.png -endian LSB -depth 32 -define quantum:format=floating-point ../scratch/noisy.pfm
"$OIDN" --threads 2 --ldr ../scratch/noisy.pfm --srgb -o ../scratch/lit.pfm
convert ../scratch/lit.pfm -quality 95 public/operations/atrium.webp
