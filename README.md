# DHIKRA

*Remember more. Live independently.*

DHIKRA is a prototype we built for our AI & Ethics project. The idea is a support system for people with dementia: smart glasses, an earpiece and a bracelet, all connected to a phone app. The app has two modes, one for the patient and one for the caregiver, and both share the same live data.

**Please note:** this is only a prototype. The app itself works (screens, reminders, alerts, navigation), but the face recognition, voice understanding, wearables, GPS and health readings are all simulated. Every person and piece of data in it is made up, and the app never gives a diagnosis.

## Why ethics matters here

Dementia patients are vulnerable, so we tried to build with that in mind:

- Everything stays on the device. There is no cloud, no tracking and no video is stored. Users can export or delete their dataat any time.
- If the app isn't at least 80% sure who someone is, it doesn't guess a name.
- Medication confirmations are marked as "self-reported", because the app can't prove the pill was taken.
- Each caregiver only sees what their role allows.

## How to run it

You need [Node.js](https://nodejs.org) (version 20 or newer). Then, in the project folder:

```bash
npm install
npx expo start --web
```

The app opens in your browser. If asked for a PIN, use **1234**. To see the whole story, open the Demo Control Center and click through the Guided demo.

## Built with

Expo, React Native, TypeScript and Zustand. Licensed under MIT.