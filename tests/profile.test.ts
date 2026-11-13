import { check } from './assert.ts';
import {
  profilePatchSchema,
  resolveSettings,
  sanitizeSettings,
  DEFAULT_SETTINGS,
  MAX_BIO_LENGTH,
} from '../lib/validations/profile.ts';

export function runProfileTests() {
  console.log('\n--- Profile personalization tests ---');

  const ok = profilePatchSchema.safeParse({
    display_name: 'Nguyễn Văn A',
    settings: { bio: 'Review đồ gia dụng', niches: ['ecommerce', 'food'], avatarColor: 'sky' },
  });
  check(ok.success, 'Valid profile patch should succeed');

  const longBio = profilePatchSchema.safeParse({ settings: { bio: 'a'.repeat(MAX_BIO_LENGTH + 1) } });
  check(!longBio.success, 'Bio over the limit should fail');

  const tooManyNiches = profilePatchSchema.safeParse({
    settings: { niches: ['education', 'news', 'travel', 'food'] },
  });
  check(!tooManyNiches.success, 'More than 3 niches should fail');

  const duplicateNiches = profilePatchSchema.safeParse({ settings: { niches: ['food', 'food'] } });
  check(!duplicateNiches.success, 'Duplicate niches should fail');

  const unknownColor = profilePatchSchema.safeParse({ settings: { avatarColor: '#ff0000' } });
  check(!unknownColor.success, 'Free-form avatar color should fail');

  const unknownNiche = profilePatchSchema.safeParse({ settings: { niches: ['crypto'] } });
  check(!unknownNiche.success, 'Unknown niche should fail');

  const stored = sanitizeSettings({ bio: 'Hello', hack: 'x', avatarColor: 'rose' });
  check(stored.bio === 'Hello' && stored.avatarColor === 'rose', 'Known keys should be kept');
  check(!('hack' in stored), 'Unknown keys should be stripped');

  const resolved = resolveSettings({ bio: 'Hi' });
  check(resolved.defaultRatio === DEFAULT_SETTINGS.defaultRatio, 'Missing keys fall back to defaults');
  check(resolved.avatarColor === 'amber' && resolved.niches.length === 0, 'Defaults for new keys');

  console.log('✓ profile validation tests passed');
}
