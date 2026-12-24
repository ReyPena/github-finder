import { TestBed } from '@angular/core/testing';
import { fakeUser } from '../testing';
import { SavedUsers } from './saved-users';

describe('SavedUsers', () => {
  beforeEach(() => localStorage.clear());

  const stored = () => JSON.parse(localStorage.getItem('usersLocal') ?? 'null');

  it('saves a user once and deletes them', () => {
    const saved = TestBed.inject(SavedUsers);
    saved.save(fakeUser());
    saved.save(fakeUser({ name: 'Again' }));
    expect(stored()).toEqual([fakeUser()]);
    saved.remove('ada');
    expect(saved.users()).toEqual([]);
    expect(stored()).toEqual([]);
  });

  it('reads the list the 2016 version stored, duplicates and all', () => {
    const old = { ...fakeUser(), $$hashKey: 'object:3', site_admin: false };
    localStorage.setItem('usersLocal', JSON.stringify([old, old]));
    expect(TestBed.inject(SavedUsers).users()).toEqual([fakeUser()]);
  });

  it.each(['not json', '{}', 'null', '[null, 3]'])('survives bad data: %s', (value) => {
    localStorage.setItem('usersLocal', value);
    expect(TestBed.inject(SavedUsers).users()).toEqual([]);
  });

  it('repairs a saved user with missing or wrong fields', () => {
    localStorage.setItem('usersLocal', JSON.stringify([{ login: 'ada', avatar_url: 5 }]));
    expect(TestBed.inject(SavedUsers).users()).toEqual([
      fakeUser({ name: null, avatar_url: '', public_repos: 0, followers: 0, following: 0 }),
    ]);
  });

  it('keeps users that another tab saved', () => {
    const saved = TestBed.inject(SavedUsers);
    const other = fakeUser({ login: 'grace' });
    localStorage.setItem('usersLocal', JSON.stringify([other]));
    window.dispatchEvent(new StorageEvent('storage', { key: 'usersLocal' }));
    saved.save(fakeUser());
    expect(stored()).toEqual([other, fakeUser()]);
  });
});
