import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useAuth } from '@/context/AuthContext';
import {
  Shield,
  CalendarDays,
  Apple,
  Heart,
  Sparkles,
  ArrowRight,
  Check
} from 'lucide-react';

const LandingPage = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const features = [
    {
      icon: CalendarDays,
      title: 'Period Tracker',
      description: 'Track your cycle, predict your next period, and understand your body better.'
    },
    {
      icon: Apple,
      title: 'Food & Nutrition',
      description: 'Log meals, get health scores, and receive personalized dietary recommendations.'
    },
    {
      icon: Heart,
      title: 'PCOD/PCOS Care',
      description: 'Track symptoms, get lifestyle guidance, and weekly diet plans for PCOS management.'
    },
    {
      icon: Sparkles,
      title: 'Comfort Advisor',
      description: 'Clothing tips, self-care suggestions, and mood-based comfort recommendations.'
    }
  ];

  const benefits = [
    'Predict your next period accurately',
    'Get personalized food recommendations',
    'Track pad changes with smart reminders',
    'PCOS symptom monitoring & guidance',
    'Mood and energy level tracking',
    'Dressing tips based on your flow'
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="glass-nav sticky top-0 z-50 px-4 md:px-8">
        <div className="max-w-7xl mx-auto flex items-center justify-between h-16">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
              <Shield className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-serif text-xl font-semibold text-foreground">SheGuardian</span>
          </div>
          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Button onClick={() => navigate('/dashboard')} className="rounded-full px-6">
                Go to Dashboard
              </Button>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" className="rounded-full">Login</Button>
                </Link>
                <Link to="/register">
                  <Button className="rounded-full px-6">Get Started</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden px-4 md:px-8 py-16 md:py-24">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-8 animate-fade-in-up">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-full text-primary text-sm font-medium">
              <Heart className="w-4 h-4" />
              Your Personal Health Companion
            </div>
            
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-foreground leading-tight">
              Take Control of Your
              <span className="text-primary"> Menstrual Health</span>
            </h1>
            
            <p className="text-lg text-muted-foreground max-w-xl leading-relaxed">
              Track your periods, manage PCOS symptoms, get personalized nutrition guidance, 
              and receive daily comfort tips - all in one beautiful, caring app.
            </p>

            <div className="flex flex-col sm:flex-row gap-4">
              <Button 
                onClick={() => navigate(isAuthenticated ? '/dashboard' : '/register')}
                className="rounded-full px-8 py-6 text-lg shadow-lg hover:shadow-xl transition-all"
                data-testid="get-started-btn"
              >
                {isAuthenticated ? 'Go to Dashboard' : 'Start Your Journey'}
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
              <Button 
                variant="outline" 
                className="rounded-full px-8 py-6 text-lg"
                onClick={() => document.getElementById('features').scrollIntoView({ behavior: 'smooth' })}
              >
                Learn More
              </Button>
            </div>
          </div>

          <div className="lg:col-span-5 relative">
            <div className="relative aspect-square max-w-md mx-auto">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-secondary/20 rounded-3xl transform rotate-6"></div>
              <img
                src="https://images.pexels.com/photos/3820359/pexels-photo-3820359.jpeg"
                alt="Woman wellness"
                className="relative w-full h-full object-cover rounded-3xl shadow-2xl"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="px-4 md:px-8 py-16 md:py-24 bg-muted/30">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="font-serif text-3xl md:text-4xl font-medium text-foreground mb-4">
              Everything You Need
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Comprehensive tools designed for your unique needs
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <Card 
                key={index} 
                className="bg-card border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)] card-hover"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <CardContent className="p-6">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                    <feature.icon className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="font-serif text-xl font-medium text-foreground mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    {feature.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="px-4 md:px-8 py-16 md:py-24">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="relative">
            <img
              src="https://images.pexels.com/photos/1087568/pexels-photo-1087568.jpeg"
              alt="Healthy food"
              className="w-full rounded-3xl shadow-xl"
            />
          </div>

          <div className="space-y-8">
            <h2 className="font-serif text-3xl md:text-4xl font-medium text-foreground">
              Designed for Real Women, Real Problems
            </h2>
            <p className="text-muted-foreground text-lg leading-relaxed">
              SheGuardian goes beyond basic tracking. We understand the daily challenges 
              you face and provide practical, actionable guidance.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {benefits.map((benefit, index) => (
                <div key={index} className="flex items-center gap-3">
                  <div className="w-6 h-6 rounded-full bg-secondary/30 flex items-center justify-center flex-shrink-0">
                    <Check className="w-4 h-4 text-secondary" />
                  </div>
                  <span className="text-foreground text-sm">{benefit}</span>
                </div>
              ))}
            </div>

            <Button 
              onClick={() => navigate('/register')}
              className="rounded-full px-8 py-6 text-lg"
              data-testid="join-now-btn"
            >
              Join Now - It's Free
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="px-4 md:px-8 py-16 md:py-24 bg-primary/5">
        <div className="max-w-3xl mx-auto text-center space-y-8">
          <h2 className="font-serif text-3xl md:text-4xl font-medium text-foreground">
            Start Your Wellness Journey Today
          </h2>
          <p className="text-muted-foreground text-lg">
            Join thousands of women who trust SheGuardian for their health tracking needs.
          </p>
          <Button 
            onClick={() => navigate('/register')}
            size="lg"
            className="rounded-full px-12 py-6 text-lg shadow-lg"
            data-testid="create-account-btn"
          >
            Create Free Account
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-4 md:px-8 py-8 border-t border-border">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary" />
            <span className="font-serif text-lg font-medium">SheGuardian</span>
          </div>
          <p className="text-muted-foreground text-sm">
            © 2024 SheGuardian. Made with care for women's health.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
