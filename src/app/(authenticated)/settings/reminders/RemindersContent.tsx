'use client';

import { useState } from 'react';
import { Bell, Dumbbell, Pill, HeartPulse, Salad, Moon, Droplets, Plus, Check } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { 
  createReminderSetting, 
  updateReminderSetting, 
  toggleReminderEnabled,
  type ReminderSetting, 
  type ReminderType 
} from '@/lib/supabase/actions/reminders';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';

interface RemindersContentProps {
  initialSettings: ReminderSetting[];
}

const reminderTypes: Array<{
  type: ReminderType;
  icon: any;
  title: string;
  description: string;
  defaultTime: string;
  defaultMessage: string;
}> = [
  {
    type: 'workout',
    icon: Dumbbell,
    title: 'Workout Reminders',
    description: 'Get reminded to exercise',
    defaultTime: '08:00',
    defaultMessage: 'Time for your daily workout! Stay active and healthy.'
  },
  {
    type: 'medication',
    icon: Pill,
    title: 'Medication Reminders',
    description: 'Never miss your medications',
    defaultTime: '09:00',
    defaultMessage: 'Time to take your medication'
  },
  {
    type: 'checkup',
    icon: HeartPulse,
    title: 'Health Checkup Reminders',
    description: 'Track your vitals regularly',
    defaultTime: '18:00',
    defaultMessage: 'Time to log your health vitals'
  },
  {
    type: 'nutrition',
    icon: Salad,
    title: 'Nutrition Log Reminders',
    description: 'Remember to log your meals',
    defaultTime: '12:00',
    defaultMessage: 'Don\'t forget to log your meals today!'
  },
  {
    type: 'sleep',
    icon: Moon,
    title: 'Sleep Reminders',
    description: 'Get reminded before bedtime',
    defaultTime: '22:00',
    defaultMessage: '🌙 Time to prepare for a good night\'s sleep'
  },
  {
    type: 'hydration',
    icon: Droplets,
    title: 'Hydration Reminders',
    description: 'Stay hydrated throughout the day',
    defaultTime: '10:00',
    defaultMessage: '💧 Time to drink some water! Stay hydrated.'
  }
];

const daysOfWeek = [
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' },
  { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' },
  { value: 6, label: 'Sat' },
  { value: 7, label: 'Sun' }
];

export function RemindersContent({ initialSettings }: RemindersContentProps) {
  const [settings, setSettings] = useState<ReminderSetting[]>(initialSettings);
  const [editingType, setEditingType] = useState<ReminderType | null>(null);
  const router = useRouter();

  const getSetting = (type: ReminderType): ReminderSetting | undefined => {
    return settings.find(s => s.reminder_type === type);
  };

  const handleToggle = async (type: ReminderType, enabled: boolean) => {
    try {
      const existing = getSetting(type);
      
      if (existing) {
        // Update existing
        await toggleReminderEnabled(type, enabled);
        setSettings(prev => prev.map(s => 
          s.reminder_type === type ? { ...s, enabled } : s
        ));
      } else {
        // Create new with defaults
        const reminderConfig = reminderTypes.find(r => r.type === type)!;
        await createReminderSetting({
          reminderType: type,
          enabled: true,
          timeOfDay: reminderConfig.defaultTime,
          daysOfWeek: [1, 2, 3, 4, 5, 6, 7],
          customMessage: reminderConfig.defaultMessage
        });
        router.refresh(); // Refresh to get new data
      }
      
      toast.success(`${type} reminder ${enabled ? 'enabled' : 'disabled'}`);
    } catch (error) {
      toast.error('Failed to update reminder');
      console.error(error);
    }
  };

  const handleSaveSettings = async (type: ReminderType, time: string, days: number[], message: string) => {
    try {
      await updateReminderSetting(type, {
        timeOfDay: time,
        daysOfWeek: days,
        customMessage: message
      });
      
      setSettings(prev => prev.map(s => 
        s.reminder_type === type 
          ? { ...s, time_of_day: `${time}:00`, days_of_week: days, custom_message: message }
          : s
      ));
      
      setEditingType(null);
      toast.success('Reminder settings updated!');
    } catch (error) {
      toast.error('Failed to save settings');
      console.error(error);
    }
  };

  return (
    <div className="container max-w-4xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Bell className="h-8 w-8" />
          Reminder Settings
        </h1>
        <p className="text-muted-foreground mt-1">
          Configure when you want to receive health reminders
        </p>
      </div>

      {/* Reminder Cards */}
      <div className="space-y-4">
        {reminderTypes.map(reminderConfig => {
          const setting = getSetting(reminderConfig.type);
          const isEditing = editingType === reminderConfig.type;
          const Icon = reminderConfig.icon;

          return (
            <Card key={reminderConfig.type}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-primary/10">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <CardTitle>{reminderConfig.title}</CardTitle>
                      <CardDescription>{reminderConfig.description}</CardDescription>
                    </div>
                  </div>
                  <Switch
                    checked={setting?.enabled || false}
                    onCheckedChange={(enabled) => handleToggle(reminderConfig.type, enabled)}
                  />
                </div>
              </CardHeader>

              {setting?.enabled && (
                <CardContent>
                  {isEditing ? (
                    <ReminderEditor
                      setting={setting}
                      defaultConfig={reminderConfig}
                      onSave={(time, days, message) => 
                        handleSaveSettings(reminderConfig.type, time, days, message)
                      }
                      onCancel={() => setEditingType(null)}
                    />
                  ) : (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text text-sm font-medium">Time</p>
                          <p className="text-2xl font-bold font-mono">
                            {setting.time_of_day.slice(0, 5)}
                          </p>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEditingType(reminderConfig.type)}
                        >
                          Edit
                        </Button>
                      </div>

                      <div>
                        <p className="text-sm font-medium mb-2">Days</p>
                        <div className="flex gap-2">
                          {daysOfWeek.map(day => (
                            <Badge
                              key={day.value}
                              variant={setting.days_of_week.includes(day.value) ? 'default' : 'outline'}
                            >
                              {day.label}
                            </Badge>
                          ))}
                        </div>
                      </div>

                      {setting.custom_message && (
                        <div>
                          <p className="text-sm font-medium mb-1">Message</p>
                          <p className="text-sm text-muted-foreground italic">
                            &quot;{setting.custom_message}&quot;
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}

interface ReminderEditorProps {
  setting: ReminderSetting;
  defaultConfig: typeof reminderTypes[0];
  onSave: (time: string, days: number[], message: string) => void;
  onCancel: () => void;
}

function ReminderEditor({ setting, defaultConfig, onSave, onCancel }: ReminderEditorProps) {
  const [time, setTime] = useState(setting.time_of_day.slice(0, 5));
  const [selectedDays, setSelectedDays] = useState<number[]>(setting.days_of_week);
  const [message, setMessage] = useState(setting.custom_message || defaultConfig.defaultMessage);

  const toggleDay = (day: number) => {
    setSelectedDays(prev => 
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day].sort()
    );
  };

  return (
    <div className="space-y-4 pt-2">
      <div>
        <Label htmlFor="time">Time</Label>
        <Input
          id="time"
          type="time"
          value={time}
          onChange={(e) => setTime(e.target.value)}
          className="mt-1"
        />
      </div>

      <div>
        <Label>Days of Week</Label>
        <div className="flex gap-2 mt-2">
          {daysOfWeek.map(day => (
            <button
              key={day.value}
              onClick={() => toggleDay(day.value)}
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                selectedDays.includes(day.value)
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted hover:bg-muted/80'
              }`}
            >
              {day.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <Label htmlFor="message">Custom Message (Optional)</Label>
        <Input
          id="message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={defaultConfig.defaultMessage}
          className="mt-1"
        />
      </div>

      <div className="flex gap-2 pt-2">
        <Button onClick={() => onSave(time, selectedDays, message)} className="gap-2">
          <Check className="h-4 w-4" />
          Save
        </Button>
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
