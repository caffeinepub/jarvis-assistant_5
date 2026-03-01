# Jarvis Assistant

## Current State
New project. No existing code.

## Requested Changes (Diff)

### Add
- Animated front page with a Jarvis-style AI assistant UI (pulsing orb/ring animations, HUD-style elements)
- Speech recognition using the Web Speech API (browser-native, no third-party)
- Text command input as fallback
- Backend canister that processes commands and returns responses
- Responsive layout for all screen sizes
- Voice output (text-to-speech) for Jarvis responses
- Command history display
- Animated waveform/visualizer while listening

### Modify
- N/A (new project)

### Remove
- N/A (new project)

## Implementation Plan
1. Backend: Create Motoko canister with `processCommand` function that takes a text command and returns a contextual response. Include a set of built-in command handlers (greetings, time/date, weather info placeholder, jokes, facts, system info).
2. Frontend: Build a full-screen Jarvis UI with:
   - Animated central orb/ring with CSS animations (pulsing, rotating rings)
   - HUD overlay elements (corner brackets, scan lines, data readouts)
   - Speech recognition via Web Speech API (`SpeechRecognition`)
   - Text-to-speech via `SpeechSynthesis` API
   - Microphone button with active/listening state
   - Conversation transcript panel
   - Responsive design across mobile, tablet, desktop
   - Futuristic dark theme with blue/cyan accent colors
