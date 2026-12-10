import { useEffect, useMemo, useRef, useState } from 'react';
import type { QuestCardModel } from '../lib/quest-view';
import { duration, requirement, taskLabel } from '../lib/quests';
import { openQuestInDiscord } from '../lib/quest-actions';
import { useEnrollment } from './Enrollment';
import { useNotifications } from './Notifications';
import { QuestImage } from './QuestImage';
import { OrbIcon } from './QuestCard';

interface Props {
  cards: QuestCardModel[];
  stale: boolean;
  onSlideChange?: (index: number) => void;
}

function rubberband(overshoot: number, dimension: number, constant = 0.55): number {
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
}

function projectVelocity(velocityPxPerSec: number, decelerationRate = 0.994): number {
  return ((velocityPxPerSec / 1000) * decelerationRate) / (1 - decelerationRate);
}

function formatEndDate(value: string | null): string {
  const date = value ? new Date(value) : null;
  return date && Number.isFinite(date.getTime())
    ? `Ends ${date.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric' })}`
    : 'End date unavailable';
}

function describeOffer(card: QuestCardModel): string {
  const q = card.quest;
  const reward = q.rewardOrbs !== null ? `${q.rewardOrbs} Orbs` : q.rewardName ?? 'your reward';
  const taskKinds = q.selectedTaskKind ? [q.selectedTaskKind] : q.tasks;
  if (taskKinds.length && taskKinds.every((t) => t.startsWith('WATCH_VIDEO'))) {
    return `Watch the video${q.selectedTaskKind === 'WATCH_VIDEO_ON_MOBILE' ? ' on mobile' : ''} to win ${reward}!`;
  }
  if (card.progress?.unit === 'count') {
    return `Reach ${card.progress.target} ${card.progress.target === 1 ? 'achievement' : 'achievements'} in ${q.gameTitle ?? 'the activity'} to earn your reward.`;
  }
  const needs = requirement({ ...q, tasks: taskKinds });
  const extra = needs ? ` This quest ${needs}.` : '';
  if (card.progress?.unit === 'seconds') {
    return `${taskLabel(card.progress.taskKind)}${q.gameTitle ? `: ${q.gameTitle}` : ''} for ${duration(card.progress.target)} to earn ${reward}.${extra}`;
  }
  return `Complete a supported task in Discord: ${taskKinds.map(taskLabel).join(' / ')}.${extra}`;
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;
}

/** Single-surface cinematic featured banner for Available Orbs offers with 1:1 pointer drag. */
export function AvailableFeatured({ cards, stale, onSlideChange }: Props) {
  const enrollment = useEnrollment();
  const notifications = useNotifications();

  const featured = useMemo(() => {
    const withBanner = cards.filter((c) => Boolean(c.quest.banner));
    const withoutBanner = cards.filter((c) => !c.quest.banner);
    return [...withBanner, ...withoutBanner].slice(0, 3);
  }, [cards]);

  const [slide, setSlide] = useState(0);
  const activeSlide = featured.length > 0 ? Math.min(slide, featured.length - 1) : 0;

  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef({
    active: false,
    startX: 0,
    lastX: 0,
    lastTime: 0,
    velocity: 0,
    currentOffset: 0,
  });

  useEffect(() => {
    onSlideChange?.(activeSlide);
  }, [activeSlide, onSlideChange]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || dragRef.current.active) return;
    track.style.transition = prefersReducedMotion()
      ? 'none'
      : 'transform 320ms var(--ease-out)';
    track.style.transform = `translate3d(${-activeSlide * 100}%, 0, 0)`;
  }, [activeSlide, featured.length]);

  if (featured.length === 0) return null;

  function goTo(index: number) {
    const next = ((index % featured.length) + featured.length) % featured.length;
    setSlide(next);
  }

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (featured.length <= 1 || event.button !== 0) return;
    if ((event.target as HTMLElement).closest('button')) return;
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!viewport || !track) return;

    dragRef.current = {
      active: true,
      startX: event.clientX,
      lastX: event.clientX,
      lastTime: performance.now(),
      velocity: 0,
      currentOffset: -activeSlide * viewport.clientWidth,
    };
    track.style.transition = 'none';
    viewport.setPointerCapture?.(event.pointerId);
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!drag.active || !viewport || !track) return;

    const now = performance.now();
    const dt = Math.max(1, now - drag.lastTime);
    drag.velocity = ((event.clientX - drag.lastX) / dt) * 1000;
    drag.lastX = event.clientX;
    drag.lastTime = now;

    const width = Math.max(1, viewport.clientWidth);
    const minX = -(featured.length - 1) * width;
    let raw = -activeSlide * width + (event.clientX - drag.startX);
    if (raw > 0) raw = rubberband(raw, width);
    else if (raw < minX) raw = minX + rubberband(raw - minX, width);

    drag.currentOffset = raw;
    track.style.transform = `translate3d(${raw}px, 0, 0)`;
  }

  function finishDrag() {
    const drag = dragRef.current;
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!drag.active || !viewport || !track) return;
    drag.active = false;

    const width = Math.max(1, viewport.clientWidth);
    const projected = drag.currentOffset + projectVelocity(drag.velocity);
    const targetSlide = Math.max(
      0,
      Math.min(featured.length - 1, Math.round(-projected / width)),
    );

    track.style.transition = prefersReducedMotion()
      ? 'none'
      : 'transform 320ms var(--ease-out)';
    track.style.transform = `translate3d(${-targetSlide * 100}%, 0, 0)`;
    if (targetSlide !== activeSlide) {
      setSlide(targetSlide);
    }
  }

  async function handleAccept(card: QuestCardModel) {
    if (enrollment) {
      enrollment.review(card.quest.id);
      return;
    }
    try {
      const result = await openQuestInDiscord(card.quest.id);
      if (result.instruction) {
        notifications?.notify({
          title: 'Quest message',
          message: `${card.quest.name}: ${result.instruction}`,
        });
      }
    } catch (failure) {
      notifications?.notify({
        title: 'Quest action failed',
        message: failure instanceof Error ? failure.message : String(failure),
        kind: 'error',
      });
    }
  }

  return (
    <section className="featured-stage" aria-label="Featured Orbs offers">
      <div
        className={`featured-viewport${featured.length > 1 ? ' draggable' : ''}`}
        ref={viewportRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
      >
        <div
          className="featured-track"
          ref={trackRef}
          style={{ transform: `translate3d(${-activeSlide * 100}%, 0, 0)` }}
        >
          {featured.map((card, index) => {
            const { quest } = card;
            const moodIndex = index % 3;
            const rewardLabel =
              quest.rewardOrbs !== null
                ? `${quest.rewardOrbs} Orbs`
                : quest.rewardName ?? 'Quest reward';

            return (
              <div
                className={`featured-slide featured-mood-${moodIndex}`}
                key={quest.id}
                aria-hidden={index !== activeSlide}
              >
                <div className="featured-art">
                  <QuestImage
                    src={quest.banner}
                    alt=""
                    className="featured-banner-img"
                    fallback={<div className={`featured-fallback featured-fallback-${moodIndex}`} />}
                  />
                </div>
                <div className="featured-scrim" />
                <div className="featured-content">
                  <div className="featured-copy">
                    <div className="featured-meta">
                      <span>
                        Promoted by{' '}
                        {quest.publisherVerified === true && (
                          <svg
                            className="verified-badge"
                            aria-label="Verified publisher"
                            viewBox="0 0 16 16"
                          >
                            <path
                              fill="#3ba55d"
                              d="m8 0 2 2 3-.1.5 3 2.5 2-2 2 .1 3-3 .5L8 16l-2-2-3 .1-.5-3L0 8l2-2-.1-3 3-.5z"
                            />
                            <path
                              fill="none"
                              stroke="white"
                              strokeWidth="1.6"
                              d="m4 8 2.5 2.5L12 5"
                            />
                          </svg>
                        )}
                        <strong>{quest.publisher ?? 'Publisher unavailable'}</strong>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular">{formatEndDate(quest.expiresAt)}</span>
                    </div>
                    <div className="featured-wordmark">
                      <QuestImage
                        src={quest.logotype}
                        alt=""
                        className="featured-logo-img"
                        fallback={<span>{quest.gameTitle ?? quest.name}</span>}
                      />
                    </div>
                    <p className="featured-desc">{describeOffer(card)}</p>
                  </div>
                  <div className="featured-actions">
                    <span className="featured-reward">
                      {quest.rewardOrbs !== null && <OrbIcon />}
                      {rewardLabel}
                    </span>
                    <button
                      type="button"
                      className="featured-btn"
                      tabIndex={index === activeSlide ? 0 : -1}
                      disabled={stale || Boolean(enrollment?.disabled)}
                      onClick={() => void handleAccept(card)}
                    >
                      {enrollment ? 'Accept quest' : 'Accept in Discord'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {featured.length > 1 && (
        <div className="carousel-controls">
          <div className="carousel-dots" role="tablist" aria-label="Featured offers">
            {featured.map((card, index) => (
              <button
                key={card.quest.id}
                type="button"
                className={`carousel-dot${index === activeSlide ? ' active' : ''}`}
                role="tab"
                aria-selected={index === activeSlide}
                aria-label={card.quest.name}
                onClick={() => goTo(index)}
              />
            ))}
          </div>
          <div className="carousel-arrows">
            <button
              type="button"
              className="carousel-arrow"
              aria-label="Previous offer"
              onClick={() => goTo(activeSlide - 1)}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>
            <button
              type="button"
              className="carousel-arrow"
              aria-label="Next offer"
              onClick={() => goTo(activeSlide + 1)}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
