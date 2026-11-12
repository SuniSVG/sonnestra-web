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
  console.assert(ok.success, 'Valid profile patch should succeed');

  const longBio = profilePatchSchema.safeParse({ settings: { bio: 'a'.repeat(MAX_BIO_LENGTH + 1) } });
  console.assert(!longBio.success, 'Bio over the limit should fail');

  const tooManyNiches = profilePatchSchema.safeParse({
    settings: { niches: ['education', 'news', 'travel', 'food'] },
  });
  console.assert(!tooManyNiches.success, 'More than 3 niches should fail');

  const duplicateNiches = profilePatchSchema.safeParse({ settings: { niches: ['food', 'food'] } });
  console.assert(!duplicateNiches.success, 'Duplicate niches should fail');

  const unknownColor = profilePatchSchema.safeParse({ settings: { avatarColor: '#ff0000' } });
  console.assert(!unknownColor.success, 'Free-form avatar color should fail');

  const unknownNiche = profilePatchSchema.safeParse({ settings: { niches: ['crypto'] } });
  console.assert(!unknownNiche.success, 'Unknown niche should fail');

  const stored = sanitizeSettings({ bio: 'Hello', hack: 'x', avatarColor: 'rose' });
  console.assert(stored.bio === 'Hello' && stored.avatarColor === 'rose', 'Known keys should be kept');
  console.assert(!('hack' in stored), 'Unknown keys should be stripped');

  const resolved = resolveSettings({ bio: 'Hi' });
  console.assert(resolved.defaultRatio === DEFAULT_SETTINGS.defaultRatio, 'Missing keys fall back to defaults');
  console.assert(resolved.avatarColor === 'amber' && resolved.niches.length === 0, 'Defaults for new keys');

  console.log('✓ profile validation tests passed');
}
