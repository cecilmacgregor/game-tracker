import { useEffect, useId, useRef, useState } from 'react';
import { useDialog } from '../hooks/useDialog';
import { GAME_PRESETS, getPlayerColor } from '../presets';
import type { GameSettings, Player, ThemePreference, WinCondition } from '../types';
import { formatDurationCompact } from '../utils/time';
import {
  ChevronDownIcon,
  ChevronUpIcon,
  CloseIcon,
  SettingsIcon,
  TrashIcon,
  UserPlusIcon,
} from './Icons';

interface SettingsDialogProps {
  open: boolean;
  settings: GameSettings;
  players: Player[];
  theme: ThemePreference;
  systemScheme: 'light' | 'dark';
  wakeLockSupported: boolean;
  onClose: () => void;
  onSave: (nextSettings: GameSettings, nextPlayers: Player[]) => void;
  onChangeTheme: (next: ThemePreference) => void;
}

const THRESHOLD_PRESETS = [30, 45, 60, 90, 120];
const RAMP_PRESETS = [
  { label: 'Fast (30s)', seconds: 30 },
  { label: 'Normal (60s)', seconds: 60 },
  { label: 'Gradual (2m)', seconds: 120 },
];

interface PulseSpeedRampFieldProps {
  rampSeconds: number;
  onChange: (rampSeconds: number) => void;
}

function PulseSpeedRampField({ rampSeconds, onChange }: PulseSpeedRampFieldProps) {
  const labelId = useId();
  const descriptionId = useId();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', marginBlockStart: '0.25rem' }}>
      <div className="field-label-col">
        <span id={labelId} className="field-label-title">
          Pulse Speed Ramp
        </span>
        <span id={descriptionId} className="field-label-desc">
          Time in overtime to reach max pulse speed
        </span>
      </div>

      <div
        className="segmented"
        role="radiogroup"
        aria-labelledby={labelId}
        aria-describedby={descriptionId}
      >
        {RAMP_PRESETS.map((opt) => (
          <label key={opt.seconds} className="segmented-option">
            <input
              type="radio"
              name="ramp-seconds"
              value={opt.seconds}
              checked={rampSeconds === opt.seconds}
              onChange={() => onChange(opt.seconds)}
            />
            <span>{opt.label}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

export function SettingsDialog({
  open,
  settings,
  players,
  theme,
  systemScheme,
  wakeLockSupported,
  onClose,
  onSave,
  onChangeTheme,
}: SettingsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  useDialog(dialogRef, open, onClose);

  const [draftSettings, setDraftSettings] = useState<GameSettings>(settings);
  const [draftPlayers, setDraftPlayers] = useState<Player[]>(players);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDraftSettings(settings);
      setDraftPlayers(players);
      setError(null);
    }
  }, [open, settings, players]);

  const applyPreset = (presetId: string) => {
    const preset = GAME_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setDraftSettings((prev) => ({
      ...prev,
      presetId: preset.id,
      gameName: preset.gameName,
      winCondition: preset.winCondition,
      trackScores: preset.trackScores,
      overtime: {
        ...prev.overtime,
        thresholdSeconds: preset.overtimeThresholdSeconds,
      },
    }));
  };

  const movePlayer = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= draftPlayers.length) return;
    setDraftPlayers((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const addPlayer = () => {
    if (draftPlayers.length >= 8) return;
    const nextIdx = draftPlayers.length;
    setDraftPlayers((prev) => [
      ...prev,
      {
        id: `p_${Date.now()}_${nextIdx}`,
        name: `Player ${nextIdx + 1}`,
        color: getPlayerColor(nextIdx),
      },
    ]);
  };

  const handleSave = () => {
    setError(null);
    const cleaned = draftPlayers.map((p) => ({ ...p, name: p.name.trim() }));
    if (cleaned.some((p) => !p.name)) {
      setError('Every player needs a name.');
      return;
    }
    if (cleaned.length < 2) {
      setError('You need at least 2 players.');
      return;
    }
    const lowerNames = new Set(cleaned.map((p) => p.name.toLowerCase()));
    if (lowerNames.size !== cleaned.length) {
      setError('Player names must be unique.');
      return;
    }

    const clampedThreshold = Math.min(
      600,
      Math.max(5, Math.round(draftSettings.overtime.thresholdSeconds) || 60),
    );

    onSave(
      {
        ...draftSettings,
        gameName: draftSettings.gameName.trim() || 'Game Tracker',
        overtime: {
          ...draftSettings.overtime,
          thresholdSeconds: clampedThreshold,
        },
      },
      cleaned,
    );
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      className="dialog-md"
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="modal-panel">
        <div className="modal-header">
          <h1 id={titleId} className="modal-title">
            <SettingsIcon className="icon" />
            Settings
          </h1>
          <button
            type="button"
            className="btn btn-icon"
            onClick={onClose}
            aria-label="Close settings"
          >
            <CloseIcon className="icon" />
          </button>
        </div>

        <div className="modal-body">
          {error && (
            <div className="alert-error" role="alert">
              {error}
            </div>
          )}

          {/* Game Presets & Rules */}
          <div className="settings-section">
            <span className="settings-heading">Game &amp; Rules</span>
            <div className="preset-grid" role="group" aria-label="Game presets">
              {GAME_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={`chip ${draftSettings.presetId === preset.id ? 'is-selected' : ''}`}
                  onClick={() => applyPreset(preset.id)}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <label className="field-row">
              <span className="field-label-col">
                <span className="field-label-title">Game Title</span>
              </span>
              <input
                type="text"
                className="text-input"
                style={{ maxInlineSize: '12rem' }}
                value={draftSettings.gameName}
                onChange={(e) =>
                  setDraftSettings((prev) => ({
                    ...prev,
                    presetId: 'custom',
                    gameName: e.target.value,
                  }))
                }
                placeholder="Game Tracker"
              />
            </label>

            <label className="field-row">
              <span className="field-label-col">
                <span className="field-label-title">Track Round Scores</span>
                <span className="field-label-desc">
                  Turn off for timer-only games
                </span>
              </span>
              <input
                type="checkbox"
                role="switch"
                checked={draftSettings.trackScores}
                onChange={(e) =>
                  setDraftSettings((prev) => ({
                    ...prev,
                    presetId: 'custom',
                    trackScores: e.target.checked,
                  }))
                }
                {...({ switch: '' } as Record<string, string>)}
              />
            </label>

            {draftSettings.trackScores && (
              <div className="segmented" role="radiogroup" aria-label="Winning score rule">
                {(['lowest', 'highest'] as WinCondition[]).map((rule) => (
                  <label key={rule} className="segmented-option">
                    <input
                      type="radio"
                      name="win-condition"
                      value={rule}
                      checked={draftSettings.winCondition === rule}
                      onChange={() =>
                        setDraftSettings((prev) => ({
                          ...prev,
                          presetId: 'custom',
                          winCondition: rule,
                        }))
                      }
                    />
                    <span>{rule === 'lowest' ? 'Lowest Score Wins' : 'Highest Score Wins'}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* Overtime Visual Alert */}
          <div className="settings-section">
            <span className="settings-heading">Turn Overtime Alert</span>

            <label className="field-row">
              <span className="field-label-col">
                <span className="field-label-title">Red Pulse Alert</span>
                <span className="field-label-desc">
                  Screen pulses red faster the longer a turn runs over
                </span>
              </span>
              <input
                type="checkbox"
                role="switch"
                checked={draftSettings.overtime.enabled}
                onChange={(e) =>
                  setDraftSettings((prev) => ({
                    ...prev,
                    overtime: { ...prev.overtime, enabled: e.target.checked },
                  }))
                }
                {...({ switch: '' } as Record<string, string>)}
              />
            </label>

            {draftSettings.overtime.enabled && (
              <>
                <div className="field-row">
                  <label htmlFor="overtime-threshold" className="field-label-col">
                    <span className="field-label-title">Start Alert After</span>
                    <span className="field-label-desc">
                      Currently {formatDurationCompact(draftSettings.overtime.thresholdSeconds)}
                    </span>
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <input
                      id="overtime-threshold"
                      type="number"
                      min={5}
                      max={600}
                      step={5}
                      inputMode="numeric"
                      className="number-input number-input-sm"
                      value={draftSettings.overtime.thresholdSeconds}
                      onChange={(e) =>
                        setDraftSettings((prev) => ({
                          ...prev,
                          overtime: {
                            ...prev.overtime,
                            thresholdSeconds: Number(e.target.value) || 0,
                          },
                        }))
                      }
                    />
                    <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>sec</span>
                  </div>
                </div>

                <div className="preset-grid" role="group" aria-label="Alert threshold presets">
                  {THRESHOLD_PRESETS.map((secs) => (
                    <button
                      key={secs}
                      type="button"
                      className={`chip ${draftSettings.overtime.thresholdSeconds === secs ? 'is-selected' : ''}`}
                      onClick={() =>
                        setDraftSettings((prev) => ({
                          ...prev,
                          overtime: { ...prev.overtime, thresholdSeconds: secs },
                        }))
                      }
                    >
                      {formatDurationCompact(secs)}
                    </button>
                  ))}
                </div>

                <PulseSpeedRampField
                  rampSeconds={draftSettings.overtime.rampSeconds}
                  onChange={(rampSeconds) =>
                    setDraftSettings((prev) => ({
                      ...prev,
                      overtime: { ...prev.overtime, rampSeconds },
                    }))
                  }
                />
              </>
            )}
          </div>

          {/* Players & Seating Order */}
          <div className="settings-section">
            <span className="settings-heading">
              Players &amp; Turn Order (Preserves Scores)
            </span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              {draftPlayers.map((player, idx) => (
                <div key={player.id} className="player-edit-row">
                  <span
                    className="seat-dot"
                    style={{ backgroundColor: player.color }}
                    aria-hidden="true"
                  >
                    {idx + 1}
                  </span>
                  <input
                    type="text"
                    className="text-input"
                    value={player.name}
                    aria-label={`Player ${idx + 1} name`}
                    placeholder={`Player ${idx + 1}`}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDraftPlayers((prev) =>
                        prev.map((p) => (p.id === player.id ? { ...p, name: val } : p)),
                      );
                    }}
                  />
                  <div className="reorder-group">
                    <button
                      type="button"
                      className="btn btn-icon"
                      disabled={idx === 0}
                      onClick={() => movePlayer(idx, -1)}
                      aria-label={`Move ${player.name || `Player ${idx + 1}`} earlier`}
                    >
                      <ChevronUpIcon className="icon icon-sm" />
                    </button>
                    <button
                      type="button"
                      className="btn btn-icon"
                      disabled={idx === draftPlayers.length - 1}
                      onClick={() => movePlayer(idx, 1)}
                      aria-label={`Move ${player.name || `Player ${idx + 1}`} later`}
                    >
                      <ChevronDownIcon className="icon icon-sm" />
                    </button>
                    <button
                      type="button"
                      className="btn btn-icon"
                      disabled={draftPlayers.length <= 2}
                      onClick={() =>
                        setDraftPlayers((prev) => prev.filter((p) => p.id !== player.id))
                      }
                      aria-label={`Remove ${player.name || `Player ${idx + 1}`}`}
                    >
                      <TrashIcon className="icon icon-sm" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {draftPlayers.length < 8 && (
              <button type="button" className="btn-add-player" onClick={addPlayer}>
                <UserPlusIcon className="icon icon-sm" />
                Add Player
              </button>
            )}
          </div>

          {/* Display & Device */}
          <div className="settings-section">
            <span className="settings-heading">Display &amp; Device</span>

            <div className="segmented" role="radiogroup" aria-label="Color theme">
              {(
                [
                  {
                    value: 'system',
                    label: `System (${systemScheme === 'dark' ? 'Dark' : 'Light'})`,
                  },
                  { value: 'light', label: 'Light' },
                  { value: 'dark', label: 'Dark' },
                ] as const
              ).map((opt) => (
                <label key={opt.value} className="segmented-option">
                  <input
                    type="radio"
                    name="color-theme"
                    value={opt.value}
                    checked={theme === opt.value}
                    onChange={() => onChangeTheme(opt.value)}
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>

            <label className="field-row">
              <span className="field-label-col">
                <span className="field-label-title">Keep Screen Awake</span>
                <span className="field-label-desc">
                  {wakeLockSupported
                    ? 'Prevents phone sleep while a turn timer is running'
                    : 'Requires HTTPS or installed PWA in this browser'}
                </span>
              </span>
              <input
                type="checkbox"
                role="switch"
                checked={draftSettings.wakeLockEnabled}
                onChange={(e) =>
                  setDraftSettings((prev) => ({
                    ...prev,
                    wakeLockEnabled: e.target.checked,
                  }))
                }
                {...({ switch: '' } as Record<string, string>)}
              />
            </label>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSave}>
            Save Settings
          </button>
        </div>
      </div>
    </dialog>
  );
}
