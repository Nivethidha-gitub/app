import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';
import Layout from '@/components/Layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Smile, Plus, Sparkles, Battery, Frown } from 'lucide-react';
import { format } from 'date-fns';

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

const MoodTracker = () => {
  const { getAuthHeaders } = useAuth();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    date: format(new Date(), 'yyyy-MM-dd'),
    mood: 'calm',
    energy_level: 3,
    pain_areas: [],
    notes: ''
  });

  const moods = [
    { value: 'happy', label: 'Happy', emoji: '😊' },
    { value: 'sad', label: 'Sad', emoji: '😢' },
    { value: 'anxious', label: 'Anxious', emoji: '😰' },
    { value: 'irritable', label: 'Irritable', emoji: '😤' },
    { value: 'calm', label: 'Calm', emoji: '😌' },
    { value: 'tired', label: 'Tired', emoji: '😴' }
  ];

  const painAreas = [
    { id: 'cramps', label: 'Cramps' },
    { id: 'headache', label: 'Headache' },
    { id: 'back_pain', label: 'Back Pain' },
    { id: 'breast_tenderness', label: 'Breast Tenderness' }
  ];

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const response = await axios.get(`${API_URL}/mood-logs`, { headers: getAuthHeaders() });
      setLogs(response.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/mood-logs`, formData, { headers: getAuthHeaders() });
      toast.success('Mood logged successfully!');
      setDialogOpen(false);
      fetchData();
      setFormData({
        date: format(new Date(), 'yyyy-MM-dd'),
        mood: 'calm',
        energy_level: 3,
        pain_areas: [],
        notes: ''
      });
    } catch (error) {
      toast.error('Failed to log mood');
    }
  };

  const togglePainArea = (areaId) => {
    setFormData(prev => ({
      ...prev,
      pain_areas: prev.pain_areas.includes(areaId)
        ? prev.pain_areas.filter(id => id !== areaId)
        : [...prev.pain_areas, areaId]
    }));
  };

  const getMoodEmoji = (mood) => {
    const found = moods.find(m => m.value === mood);
    return found ? found.emoji : '😊';
  };

  const todayLog = logs.find(log => log.date === format(new Date(), 'yyyy-MM-dd'));

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-96">
          <div className="animate-pulse text-primary">Loading...</div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div data-testid="mood-tracker-page" className="space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold text-foreground">Mood Tracker</h1>
            <p className="text-muted-foreground mt-1">Track your mood and get personalized comfort tips</p>
          </div>
          
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="rounded-full gap-2" data-testid="log-mood-btn">
                <Plus className="w-4 h-4" />
                Log Mood
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle className="font-serif text-2xl">How are you feeling?</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-6 mt-4">
                <div className="space-y-2">
                  <Label htmlFor="date">Date</Label>
                  <Input
                    id="date"
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    required
                    data-testid="mood-date-input"
                  />
                </div>

                <div className="space-y-3">
                  <Label>Current Mood</Label>
                  <div className="grid grid-cols-3 gap-3">
                    {moods.map((mood) => (
                      <button
                        key={mood.value}
                        type="button"
                        onClick={() => setFormData({ ...formData, mood: mood.value })}
                        className={`p-4 rounded-xl text-center transition-all ${
                          formData.mood === mood.value
                            ? 'bg-primary/20 ring-2 ring-primary'
                            : 'bg-muted/50 hover:bg-muted'
                        }`}
                        data-testid={`mood-select-${mood.value}`}
                      >
                        <span className="text-2xl block mb-1">{mood.emoji}</span>
                        <span className="text-sm text-foreground">{mood.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Energy Level: {formData.energy_level}/5</Label>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    value={formData.energy_level}
                    onChange={(e) => setFormData({ ...formData, energy_level: parseInt(e.target.value) })}
                    className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
                    data-testid="mood-energy-slider"
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Very Low</span>
                    <span>Very High</span>
                  </div>
                </div>

                <div className="space-y-3">
                  <Label>Any Pain Today?</Label>
                  <div className="grid grid-cols-2 gap-3">
                    {painAreas.map((area) => (
                      <div
                        key={area.id}
                        onClick={() => togglePainArea(area.id)}
                        className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all ${
                          formData.pain_areas.includes(area.id)
                            ? 'bg-primary/20 ring-1 ring-primary'
                            : 'bg-muted/50 hover:bg-muted'
                        }`}
                        data-testid={`pain-area-${area.id}`}
                      >
                        <Checkbox 
                          checked={formData.pain_areas.includes(area.id)}
                          onCheckedChange={() => togglePainArea(area.id)}
                        />
                        <span className="text-sm text-foreground">{area.label}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="notes">Notes (optional)</Label>
                  <Textarea
                    id="notes"
                    placeholder="How are you feeling? Any thoughts to share?"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="resize-none"
                    rows={3}
                    data-testid="mood-notes-input"
                  />
                </div>

                <Button type="submit" className="w-full rounded-full" data-testid="mood-submit-btn">
                  Save Mood
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Today's Mood */}
        {todayLog ? (
          <Card className="bg-gradient-to-r from-primary/10 to-secondary/10 border-none">
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-primary/20 flex items-center justify-center text-3xl">
                    {getMoodEmoji(todayLog.mood)}
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Today's Mood</p>
                    <p className="font-serif text-2xl font-semibold text-foreground capitalize">
                      {todayLog.mood}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <Battery className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">
                        Energy: {todayLog.energy_level}/5
                      </span>
                    </div>
                  </div>
                </div>

                {todayLog.comfort_tips?.length > 0 && (
                  <div className="flex-1 max-w-md">
                    <p className="text-sm font-medium text-foreground mb-2 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-primary" />
                      Comfort Tips for You
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {todayLog.comfort_tips.slice(0, 3).map((tip, i) => (
                        <Badge key={i} variant="outline" className="bg-background/50">
                          {tip}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="bg-muted/30 border-none">
            <CardContent className="p-6 text-center">
              <Smile className="w-12 h-12 mx-auto mb-3 text-muted-foreground" />
              <p className="text-foreground font-medium">You haven't logged your mood today</p>
              <p className="text-muted-foreground text-sm mt-1">How are you feeling right now?</p>
              <Button 
                onClick={() => setDialogOpen(true)} 
                className="rounded-full mt-4"
              >
                Log Your Mood
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Mood History */}
        <Card className="bg-card border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
          <CardHeader>
            <CardTitle className="font-serif text-xl">Mood History</CardTitle>
          </CardHeader>
          <CardContent>
            {logs.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Smile className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <p className="text-lg">No mood entries yet</p>
                <p className="text-sm mt-2">Start tracking to understand your patterns</p>
              </div>
            ) : (
              <div className="space-y-4">
                {logs.slice(0, 10).map((log) => (
                  <div key={log.id} className="p-4 bg-muted/30 rounded-xl">
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <span className="text-2xl">{getMoodEmoji(log.mood)}</span>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-medium text-foreground capitalize">{log.mood}</p>
                            <Badge variant="outline" className="text-xs">
                              Energy: {log.energy_level}/5
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground mt-1">
                            {format(new Date(log.date), 'EEEE, MMMM d, yyyy')}
                          </p>
                          {log.pain_areas?.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {log.pain_areas.map((area, i) => (
                                <Badge key={i} variant="secondary" className="text-xs">
                                  {area.replace('_', ' ')}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      {log.comfort_tips?.length > 0 && (
                        <div className="md:max-w-xs">
                          <p className="text-xs text-muted-foreground mb-1">Tips:</p>
                          <p className="text-sm text-foreground">
                            {log.comfort_tips[0]}
                          </p>
                        </div>
                      )}
                    </div>

                    {log.notes && (
                      <p className="text-sm text-muted-foreground mt-3 pl-11 italic">
                        "{log.notes}"
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
};

export default MoodTracker;
