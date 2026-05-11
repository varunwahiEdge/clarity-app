const SUPABASE_URL = 'https://yfilusbsimzkytkeczvb.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlmaWx1c2JzaW16a3l0a2VjenZiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg1MDA0NTAsImV4cCI6MjA5NDA3NjQ1MH0.2kebvnPY4KooW2j257ohvuMZ7MKl891ki-49JNSUj50';

const sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const DEFAULT_QUESTIONS = [
  { section: 'Healthy Eating', text: 'Ate 180g+ of protein', weight: 3 },
  { section: 'Healthy Eating', text: 'Avoided sugar / sweets', weight: 2 },
  { section: 'Healthy Eating', text: 'Avoided junk / processed food', weight: 2 },
  { section: 'Healthy Eating', text: 'Drank 3L+ of water', weight: 2 },
  { section: 'Healthy Eating', text: 'Ate vegetables / salad', weight: 1 },
  { section: 'Lifestyle', text: "Didn't vape", weight: 3 },
  { section: 'Lifestyle', text: "Didn't smoke", weight: 3 },
  { section: 'Lifestyle', text: "Didn't drink alcohol", weight: 2 },
  { section: 'Lifestyle', text: "Didn't binge drink", weight: 3 },
  { section: 'Lifestyle', text: 'Slept before 11 PM', weight: 2 },
  { section: 'Lifestyle', text: 'Woke up before 8 AM', weight: 1 },
  { section: 'Lifestyle', text: 'No doom scrolling (< 30 min)', weight: 1 },
  { section: 'Workout', text: 'Swam', weight: 3 },
  { section: 'Workout', text: 'Hit the gym', weight: 3 },
  { section: 'Workout', text: 'Did cardio', weight: 2 },
  { section: 'Workout', text: 'Stretched / mobility work', weight: 1 },
  { section: 'Relationships', text: 'Spoke to Mom', weight: 2 },
  { section: 'Relationships', text: 'Spoke to Dad', weight: 2 },
  { section: 'Relationships', text: 'Spoke to Wife', weight: 3 },
  { section: 'Relationships', text: 'Spoke to family / friends', weight: 1 },
];

const SECTION_ICONS = {
  'Healthy Eating': '🥗',
  'Lifestyle': '🌿',
  'Workout': '💪',
  'Relationships': '🤝',
  'Other': '📌'
};
