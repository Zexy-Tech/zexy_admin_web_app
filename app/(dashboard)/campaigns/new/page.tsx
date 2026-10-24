'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell, Sparkles, Send, Users, Video, Heart, MapPin, UserCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MultiSelect, MultiSelectOption } from '@/components/ui/multi-select';
import { campaignsApi } from '@/lib/api/campaigns';
import { usersApi, User } from '@/lib/api/users';
import { dummyCreators } from '@/lib/mock/creators';
import { dummyFans } from '@/lib/mock/fans';
import { toast } from 'sonner';

const DEFAULT_CITIES = ['Mumbai', 'Delhi', 'Bengaluru', 'Pune', 'Hyderabad', 'Chennai', 'Kolkata', 'Ahmedabad'];

export default function NewCampaignPage() {
  const router = useRouter();

  // Form states in requested order:
  // 1. Title
  // 2. Discription
  // 3. city (Multiselect with all option)
  // 4. gender (multiselect with all option)
  // 5. select fan (multiselect with all option, dependent on city & gender)
  // 6. select creator (multiselect with all option, dependent on city & gender)

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  // Master data
  const [creators, setCreators] = useState<User[]>([]);
  const [fans, setFans] = useState<User[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Field 3: City selection state
  const [isAllCitiesSelected, setIsAllCitiesSelected] = useState(true);
  const [selectedCities, setSelectedCities] = useState<string[]>([]);

  // Field 4: Gender selection state
  const [isAllGendersSelected, setIsAllGendersSelected] = useState(true);
  const [selectedGenders, setSelectedGenders] = useState<string[]>(['male', 'female', 'other']);

  // Field 5: Select Fan selection state
  const [isAllFansSelected, setIsAllFansSelected] = useState(true);
  const [selectedFanIds, setSelectedFanIds] = useState<number[]>([]);

  // Field 6: Select Creator selection state
  const [isAllCreatorsSelected, setIsAllCreatorsSelected] = useState(true);
  const [selectedCreatorIds, setSelectedCreatorIds] = useState<number[]>([]);

  // Initial data loading
  useEffect(() => {
    let isMounted = true;
    const loadUsers = async () => {
      try {
        setIsLoadingUsers(true);
        const [creatorsRes, fansRes] = await Promise.allSettled([
          usersApi.listCreators({ limit: 100, offset: 0, include_deleted: false }),
          usersApi.listFans({ limit: 100, offset: 0, include_deleted: false }),
        ]);

        if (!isMounted) return;

        const loadedCreators =
          creatorsRes.status === 'fulfilled' && creatorsRes.value?.users?.length
            ? creatorsRes.value.users
            : dummyCreators;

        const loadedFans =
          fansRes.status === 'fulfilled' && fansRes.value?.users?.length
            ? fansRes.value.users
            : dummyFans;

        setCreators(loadedCreators);
        setFans(loadedFans);
      } catch {
        if (!isMounted) return;
        setCreators(dummyCreators);
        setFans(dummyFans);
      } finally {
        if (isMounted) setIsLoadingUsers(false);
      }
    };

    loadUsers();
    return () => {
      isMounted = false;
    };
  }, []);

  // Compute all unique cities across creators, fans, and defaults
  const allAvailableCities = useMemo(() => {
    const citySet = new Set<string>();
    for (const c of creators) {
      if (c.city && c.city.trim()) citySet.add(c.city.trim());
    }
    for (const f of fans) {
      if (f.city && f.city.trim()) citySet.add(f.city.trim());
    }
    for (const defCity of DEFAULT_CITIES) {
      citySet.add(defCity);
    }
    return Array.from(citySet).sort((a, b) => a.localeCompare(b));
  }, [creators, fans]);

  // Sync initial selected cities once cities are loaded
  useEffect(() => {
    if (allAvailableCities.length > 0 && selectedCities.length === 0 && isAllCitiesSelected) {
      setSelectedCities(allAvailableCities);
    }
  }, [allAvailableCities]);

  // Options for Field 3: City
  const cityOptions: MultiSelectOption[] = useMemo(() => {
    return allAvailableCities.map((cityName) => ({
      value: cityName,
      label: cityName,
      badge: 'City',
    }));
  }, [allAvailableCities]);

  // Options for Field 4: Gender
  const genderOptions: MultiSelectOption[] = useMemo(() => {
    return [
      { value: 'male', label: 'Male', genderBadge: 'male' },
      { value: 'female', label: 'Female', genderBadge: 'female' },
      { value: 'other', label: 'Other', genderBadge: 'other' },
    ];
  }, []);

  // Field 5: Filter fans based on selected City and Gender
  const filteredFans = useMemo(() => {
    const selectedCitySet = new Set(selectedCities.map((c) => c.toLowerCase()));
    const selectedGenderSet = new Set(selectedGenders.map((g) => g.toLowerCase()));

    return fans.filter((fan) => {
      // City check
      if (!isAllCitiesSelected) {
        const fanCity = (fan.city || '').trim().toLowerCase();
        if (!fanCity || !selectedCitySet.has(fanCity)) return false;
      }

      // Gender check
      if (!isAllGendersSelected) {
        const fanGender = (fan.gender || 'other').trim().toLowerCase();
        if (!selectedGenderSet.has(fanGender)) return false;
      }

      return true;
    });
  }, [fans, isAllCitiesSelected, selectedCities, isAllGendersSelected, selectedGenders]);

  // Field 6: Filter creators based on selected City and Gender
  const filteredCreators = useMemo(() => {
    const selectedCitySet = new Set(selectedCities.map((c) => c.toLowerCase()));
    const selectedGenderSet = new Set(selectedGenders.map((g) => g.toLowerCase()));

    return creators.filter((creator) => {
      // City check
      if (!isAllCitiesSelected) {
        const creatorCity = (creator.city || '').trim().toLowerCase();
        if (!creatorCity || !selectedCitySet.has(creatorCity)) return false;
      }

      // Gender check
      if (!isAllGendersSelected) {
        const creatorGender = (creator.gender || 'other').trim().toLowerCase();
        if (!selectedGenderSet.has(creatorGender)) return false;
      }

      return true;
    });
  }, [creators, isAllCitiesSelected, selectedCities, isAllGendersSelected, selectedGenders]);

  // Update selected Fan IDs when filtered fans change
  useEffect(() => {
    const matchingIds = filteredFans.map((f) => f.id);
    if (isAllFansSelected) {
      setSelectedFanIds(matchingIds);
    } else {
      // Prune selected fans that no longer match the active city/gender filter
      setSelectedFanIds((prev) => prev.filter((id) => matchingIds.includes(id)));
    }
  }, [filteredFans, isAllFansSelected]);

  // Update selected Creator IDs when filtered creators change
  useEffect(() => {
    const matchingIds = filteredCreators.map((c) => c.id);
    if (isAllCreatorsSelected) {
      setSelectedCreatorIds(matchingIds);
    } else {
      // Prune selected creators that no longer match the active city/gender filter
      setSelectedCreatorIds((prev) => prev.filter((id) => matchingIds.includes(id)));
    }
  }, [filteredCreators, isAllCreatorsSelected]);

  // Fan options for Field 5 dropdown
  const fanOptions: MultiSelectOption[] = useMemo(() => {
    return filteredFans.map((fan) => ({
      value: fan.id,
      label: fan.name || fan.username || `Fan #${fan.id}`,
      subLabel: `${fan.mobile ? `${fan.mobile} • ` : ''}@${fan.username || 'user'}`,
      cityBadge: fan.city || undefined,
      genderBadge: fan.gender || undefined,
    }));
  }, [filteredFans]);

  // Creator options for Field 6 dropdown
  const creatorOptions: MultiSelectOption[] = useMemo(() => {
    return filteredCreators.map((creator) => ({
      value: creator.id,
      label: creator.name || creator.username || `Creator #${creator.id}`,
      subLabel: `${creator.mobile ? `${creator.mobile} • ` : ''}@${creator.username || 'creator'}`,
      cityBadge: creator.city || undefined,
      genderBadge: creator.gender || undefined,
    }));
  }, [filteredCreators]);

  // Handlers for Field 3: City
  const handleCityChange = (values: (string | number)[], isAll: boolean) => {
    setIsAllCitiesSelected(isAll);
    setSelectedCities(values as string[]);
  };

  // Handlers for Field 4: Gender
  const handleGenderChange = (values: (string | number)[], isAll: boolean) => {
    setIsAllGendersSelected(isAll);
    setSelectedGenders(values as string[]);
  };

  // Handlers for Field 5: Select Fan
  const handleFanChange = (values: (string | number)[], isAll: boolean) => {
    setIsAllFansSelected(isAll);
    setSelectedFanIds(values as number[]);
  };

  // Handlers for Field 6: Select Creator
  const handleCreatorChange = (values: (string | number)[], isAll: boolean) => {
    setIsAllCreatorsSelected(isAll);
    setSelectedCreatorIds(values as number[]);
  };

  // Calculations for summary & submission
  const effectiveFanRecipients = isAllFansSelected ? filteredFans.length : selectedFanIds.length;
  const effectiveCreatorRecipients = isAllCreatorsSelected ? filteredCreators.length : selectedCreatorIds.length;
  const totalTargetedUsers = effectiveFanRecipients + effectiveCreatorRecipients;

  // Form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedTitle = title.trim();
    const trimmedBody = description.trim();

    if (!trimmedTitle) {
      toast.error('Please enter a notification title');
      return;
    }

    if (!trimmedBody) {
      toast.error('Please enter a notification description');
      return;
    }

    if (totalTargetedUsers <= 0) {
      toast.error('Please select at least one fan or creator (or select All) to send the notification');
      return;
    }

    setIsSubmitting(true);

    try {
      // Determine targeted IDs
      // If ALL cities, ALL genders, ALL fans, and ALL creators are selected, send to everyone
      const isGlobalBroadcast =
        isAllCitiesSelected &&
        isAllGendersSelected &&
        isAllFansSelected &&
        isAllCreatorsSelected &&
        filteredFans.length === fans.length &&
        filteredCreators.length === creators.length;

      let targeted_ids: number[] | undefined = undefined;

      if (!isGlobalBroadcast) {
        const finalFanIds = isAllFansSelected ? filteredFans.map((f) => f.id) : selectedFanIds;
        const finalCreatorIds = isAllCreatorsSelected ? filteredCreators.map((c) => c.id) : selectedCreatorIds;
        const combinedIds = Array.from(new Set([...finalFanIds, ...finalCreatorIds]));
        targeted_ids = combinedIds;
      }

      const payload = {
        title: trimmedTitle,
        body: trimmedBody,
        ...(targeted_ids && targeted_ids.length > 0 ? { targeted_ids } : {}),
      };

      const result = await campaignsApi.create(payload);

      const count = result?.users_targeted ?? targeted_ids?.length ?? totalTargetedUsers;
      toast.success(`Notification queued successfully for ${count} recipient(s)!`);
      router.push('/notification_list');
    } catch (error: any) {
      const msg = error.response?.data?.message || error.response?.data?.error?.message || 'Failed to create notification';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Breadcrumbs */}
      <div className="text-sm">
        <Link href="/notification_list" className="font-medium text-slate-800 hover:text-slate-950">
          Dashboard
        </Link>
        <span className="mx-2 text-slate-500">{'>'}</span>
        <Link href="/notification_list" className="font-medium text-slate-800 hover:text-slate-950">
          Notification
        </Link>
        <span className="mx-2 text-slate-500">{'>'}</span>
        <span className="font-medium text-slate-400">Create</span>
      </div>

      <form onSubmit={handleSubmit}>
        <Card className="border border-slate-200 shadow-sm">
          <CardContent className="p-6 md:p-8 space-y-6">
            {/* Header */}
            <div className="relative flex items-center justify-center pb-4 border-b">
              <div className="absolute left-0">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.back()}
                  className="h-8 rounded-full px-3 text-xs border-slate-200"
                  title="Back"
                >
                  <i className="fa-solid fa-arrow-left mr-1.5 text-[10px]" aria-hidden="true" />
                  Back
                </Button>
              </div>

              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" />
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  Create Notification
                </h1>
              </div>
            </div>

            {/* Subheading */}
            <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300 font-semibold text-base">
              <Bell className="w-4 h-4 text-primary" />
              <span>Notification Details & Audience</span>
            </div>

            {/* Form Fields in Requested Order */}
            <div className="space-y-5">
              {/* Field 1: Title */}
              <div className="space-y-1.5">
                <Label htmlFor="title" className="text-sm font-medium flex items-center gap-1 text-slate-800 dark:text-slate-200">
                  Title
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="title"
                  placeholder="Enter notification title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  className="h-11 border-slate-200"
                />
                <p className="text-xs text-muted-foreground">
                  Headline shown in push notifications
                </p>
              </div>

              {/* Field 2: Discription */}
              <div className="space-y-1.5">
                <Label htmlFor="description" className="text-sm font-medium flex items-center gap-1 text-slate-800 dark:text-slate-200">
                  Discription
                  <span className="text-destructive">*</span>
                </Label>
                <textarea
                  id="description"
                  placeholder="Enter notification description / message"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  rows={4}
                  className="flex w-full rounded-md border border-slate-200 bg-background px-3 py-2.5 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 resize-none"
                />
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Main notification content</span>
                  <span>{description.length} characters</span>
                </div>
              </div>

              {/* Field 3: City (Multiselect, with all option) */}
              <div className="space-y-1.5">
                <MultiSelect
                  id="city-select"
                  label="City (Multiselect)"
                  allOptionLabel="All Cities"
                  placeholder={isLoadingUsers ? 'Loading cities...' : 'Select cities...'}
                  searchPlaceholder="Search city name..."
                  options={cityOptions}
                  selectedValues={selectedCities}
                  isAllSelected={isAllCitiesSelected}
                  onChange={handleCityChange}
                  disabled={isLoadingUsers}
                  helperText="Select 'All Cities' or pick specific cities to filter fans and creators below."
                />
              </div>

              {/* Field 4: Gender (multiselect with all option) */}
              <div className="space-y-1.5">
                <MultiSelect
                  id="gender-select"
                  label="Gender (Multiselect)"
                  allOptionLabel="All Genders"
                  placeholder="Select genders..."
                  searchPlaceholder="Search gender..."
                  options={genderOptions}
                  selectedValues={selectedGenders}
                  isAllSelected={isAllGendersSelected}
                  onChange={handleGenderChange}
                  helperText="Select 'All Genders' or pick specific genders to filter fans and creators below."
                />
              </div>

              {/* Field 5: Select Fan (multiselect with all option, dependant on city & gender) */}
              <div className="space-y-1.5">
                <MultiSelect
                  id="fan-select"
                  label="Select Fan (Multiselect)"
                  allOptionLabel="All Fans"
                  placeholder={
                    isLoadingUsers
                      ? 'Loading fans...'
                      : filteredFans.length === 0
                      ? 'No fans match selected city & gender'
                      : 'Select fans...'
                  }
                  searchPlaceholder="Search fan by name, mobile, username..."
                  emptyMessage="No fans found matching the selected city and gender filters."
                  options={fanOptions}
                  selectedValues={selectedFanIds}
                  isAllSelected={isAllFansSelected}
                  onChange={handleFanChange}
                  disabled={isLoadingUsers || filteredFans.length === 0}
                  helperText={
                    filteredFans.length === 0
                      ? '⚠️ No fans match the current city and gender filter.'
                      : `Dependent on city & gender dropdowns • ${filteredFans.length} matching fan(s) available.`
                  }
                />
              </div>

              {/* Field 6: Select Creator (multiselect with all option, dependant on city & gender) */}
              <div className="space-y-1.5">
                <MultiSelect
                  id="creator-select"
                  label="Select Creator (Multiselect)"
                  allOptionLabel="All Creators"
                  placeholder={
                    isLoadingUsers
                      ? 'Loading creators...'
                      : filteredCreators.length === 0
                      ? 'No creators match selected city & gender'
                      : 'Select creators...'
                  }
                  searchPlaceholder="Search creator by name, mobile, username..."
                  emptyMessage="No creators found matching the selected city and gender filters."
                  options={creatorOptions}
                  selectedValues={selectedCreatorIds}
                  isAllSelected={isAllCreatorsSelected}
                  onChange={handleCreatorChange}
                  disabled={isLoadingUsers || filteredCreators.length === 0}
                  helperText={
                    filteredCreators.length === 0
                      ? '⚠️ No creators match the current city and gender filter.'
                      : `Dependent on city & gender dropdowns • ${filteredCreators.length} matching creator(s) available.`
                  }
                />
              </div>

              {/* Target Audience Summary Card */}
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/40 space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-800 dark:text-slate-200">
                  <div className="flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-primary" />
                    <span>Selected Audience Summary:</span>
                  </div>
                  <span className="text-primary font-bold">
                    {totalTargetedUsers} Total Recipient(s)
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-1">
                  <div className="p-2 rounded bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700/60">
                    <div className="text-muted-foreground flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      <span>Cities:</span>
                    </div>
                    <div className="font-medium truncate pt-0.5">
                      {isAllCitiesSelected ? 'All Cities' : `${selectedCities.length} Selected`}
                    </div>
                  </div>

                  <div className="p-2 rounded bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700/60">
                    <div className="text-muted-foreground flex items-center gap-1">
                      <Users className="w-3 h-3" />
                      <span>Genders:</span>
                    </div>
                    <div className="font-medium truncate pt-0.5">
                      {isAllGendersSelected ? 'All Genders' : `${selectedGenders.length} Selected`}
                    </div>
                  </div>

                  <div className="p-2 rounded bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700/60">
                    <div className="text-muted-foreground flex items-center gap-1">
                      <Heart className="w-3 h-3 text-rose-500" />
                      <span>Fans:</span>
                    </div>
                    <div className="font-medium truncate pt-0.5">
                      {effectiveFanRecipients} {isAllFansSelected ? '(All Filtered)' : 'Selected'}
                    </div>
                  </div>

                  <div className="p-2 rounded bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700/60">
                    <div className="text-muted-foreground flex items-center gap-1">
                      <Video className="w-3 h-3 text-blue-500" />
                      <span>Creators:</span>
                    </div>
                    <div className="font-medium truncate pt-0.5">
                      {effectiveCreatorRecipients} {isAllCreatorsSelected ? '(All Filtered)' : 'Selected'}
                    </div>
                  </div>
                </div>

                {totalTargetedUsers === 0 && (
                  <p className="text-[11px] text-amber-600 dark:text-amber-400 pt-1 font-medium">
                    ⚠️ No recipients are currently selected. Please choose at least one fan or creator.
                  </p>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.back()}
                className="flex-1 h-11 border-slate-200"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting || !title.trim() || !description.trim() || totalTargetedUsers === 0}
                className="flex-1 h-11 bg-primary text-primary-foreground shadow-md hover:bg-primary/90"
              >
                {isSubmitting ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Sending Notification...</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Send className="w-4 h-4" />
                    <span>Create Notification</span>
                  </div>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
