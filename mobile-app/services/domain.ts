import AsyncStorage from '@react-native-async-storage/async-storage';

export type Domain = 'cardiac' | 'gynae';

export const DOMAIN_LABEL: Record<Domain, string> = {
  cardiac: 'Cardiac / Diabetes',
  gynae: 'Pregnancy & Gynae',
};

const KEY = 'user_domain';

export async function getDomain(): Promise<Domain> {
  try {
    const v = await AsyncStorage.getItem(KEY);
    return v === 'gynae' ? 'gynae' : 'cardiac';
  } catch {
    return 'cardiac';
  }
}

export async function setDomain(d: Domain): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, d);
  } catch {
    // ignore storage errors; default domain is used next time
  }
}