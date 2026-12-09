import {GoogleGenAI} from '@google/genai';

export type GenieActionKey =
  | 'key_w'
  | 'key_a'
  | 'key_s'
  | 'key_d'
  | 'arrow_up'
  | 'arrow_down'
  | 'arrow_left'
  | 'arrow_right';

export interface GenieWorldController {
  sendKey: (action: 'key_down' | 'key_up', input: GenieActionKey) => Promise<void>;
  steerWorld: (text: string) => Promise<void>;
  stop: () => Promise<void>;
}

export const CYBER_SKATE_WORLD_PROMPT =
  'Continuous first-person hover-skateboarder POV riding fast down an elevated three-lane futuristic cyber-city skyrail highway at night. A sleek illuminated hover-skateboard nose is visible at the bottom edge of view, gliding smoothly forward with crisp magnetic thruster air hiss and urethane rail friction. Glowing cyan digital memory shards and amber 2x and crimson 3x score emblems hover along the lanes between sleek maglev transit cars, holographic overhead drone gates, and reflective wet obsidian track panels flanked by towering glass skyscrapers. Maintain an endless continuous route, stable first-person camera, readable lane geometry and smooth forward movement.';

export async function startGenieWorld(
  videoEl: HTMLVideoElement,
  interactionId: string,
  authToken: string,
  worldPrompt: string,
  onError: (message: string) => void,
  onEnded: () => void,
): Promise<GenieWorldController> {
  const clientAi = new GoogleGenAI({
    apiKey: authToken,
    apiVersion: 'v1beta',
  });

  const session = await clientAi.interactions.connect(interactionId, {
    transport: 'webrtc',
  });
  session.transport.setVideoElement(videoEl);

  let stopped = false;
  let steeringBusy = false;
  let lastSteerAt = 0;
  const pressed = new Set<GenieActionKey>();

  const ended = (async () => {
    try {
      for await (const event of session.receive()) {
        if (event.event_type === 'error') {
          if (!stopped) onError(event.error?.message ?? 'Genie 4 session error.');
        } else if (event.event_type === 'interaction.completed') {
          if (!stopped) {
            stopped = true;
            pressed.clear();
            onEnded();
          }
        }
      }
    } catch (err) {
      if (!stopped) {
        onError(err instanceof Error ? err.message : String(err));
      }
    }
  })();

  try {
    await session.send({
      event_type: 'world_setup',
      world_prompt: {text: worldPrompt},
    });
  } catch (err) {
    stopped = true;
    session.detach();
    throw err;
  }

  const sendKey = async (
    action: 'key_down' | 'key_up',
    input: GenieActionKey,
  ) => {
    if (stopped) return;
    if (action === 'key_down') {
      if (pressed.has(input)) return;
      pressed.add(input);
    } else {
      if (!pressed.has(input)) return;
      pressed.delete(input);
    }
    try {
      await session.send({event_type: 'user_action', action, input});
    } catch (err) {
      if (!stopped) onError(err instanceof Error ? err.message : String(err));
    }
  };

  // Steering commands are intentionally sent once. Repeating a natural-language
  // command in a tight loop can queue duplicate actions in the generated world.
  const steerWorld = async (text: string) => {
    const now = Date.now();
    if (stopped || steeringBusy || now - lastSteerAt < 700) return;
    steeringBusy = true;
    lastSteerAt = now;
    try {
      await session.send(text);
    } catch (err) {
      if (!stopped) onError(err instanceof Error ? err.message : String(err));
    } finally {
      steeringBusy = false;
    }
  };

  const stop = async () => {
    if (stopped) return;
    stopped = true;
    const keys = [...pressed];
    pressed.clear();
    try {
      for (const input of keys) {
        await session.send({event_type: 'user_action', action: 'key_up', input});
      }
      await session.complete();
      await ended;
    } catch {
      session.detach();
    }
  };

  return {sendKey, steerWorld, stop};
}
