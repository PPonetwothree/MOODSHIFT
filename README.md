# MoodShift - Emotional Regulation Tracker

A comprehensive web application for tracking emotional patterns, building resilience, and supporting mental wellbeing.

## Features

### Core Functionality
- **Unique ID Login**: No passwords, just a secure alphanumeric ID
- **Quick Mood Logging**: Log your mood in seconds with emoji-based interface
- **Detailed Entries**: Add energy levels, emotion tags, context, and notes
- **Visual Analytics**: Beautiful charts, calendars, and trend graphs
- **Streak Tracking**: Build consistency with daily streak system
- **XP & Gamification**: Earn experience points for logging and engaging

### Regulation Toolkit
- **Box Breathing**: Guided 4-4-4-4 breathing exercise
- **5-4-3-2-1 Grounding**: Sensory awareness technique
- **Quick Journaling**: Guided prompts for reflection
- **Crisis Resources**: Immediate access to support hotlines

### AI Insights
- Pattern detection based on your mood history
- Personalized suggestions for difficult days
- Weekly and monthly trend analysis
- Recovery pattern identification

### Resilience Rewards
Spend earned XP on comfort activities:
- Calming playlists
- Creative expression prompts
- Self-care menus
- Deep AI insight sessions

### Data & Privacy
- All data stored locally on your device
- No external servers or data collection
- Export your data anytime (JSON format)
- Complete control over your information

## Deployment on Netlify

### Quick Deploy

1. **Create a Netlify account** at [netlify.com](https://netlify.com)

2. **Deploy via Drag & Drop**:
   - Zip all the files (index.html, app.js, styles.css, manifest.json)
   - Go to [app.netlify.com/drop](https://app.netlify.com/drop)
   - Drag and drop the folder
   - Your site is live!

3. **Deploy via GitHub** (recommended):
   ```bash
   # Create a new repository on GitHub
   # Then in your terminal:
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin YOUR_GITHUB_REPO_URL
   git push -u origin main
   ```
   - In Netlify dashboard, click "New site from Git"
   - Connect your GitHub repository
   - Build settings should be automatic
   - Click "Deploy site"

4. **Deploy via Netlify CLI**:
   ```bash
   npm install -g netlify-cli
   netlify login
   netlify init
   netlify deploy --prod
   ```

### Custom Domain (Optional)

1. In Netlify dashboard, go to "Domain settings"
2. Click "Add custom domain"
3. Follow instructions to configure DNS

## File Structure

```
moodshift/
├── index.html          # Main HTML file
├── app.js             # Application logic
├── styles.css         # Styling and animations
├── manifest.json      # PWA configuration
└── README.md          # This file
```

## Browser Compatibility

- Chrome/Edge: ✅ Full support
- Firefox: ✅ Full support
- Safari: ✅ Full support
- Mobile browsers: ✅ Responsive design

## Features Guide

### Getting Started
1. Visit the deployed URL
2. Click "Get Started"
3. Save your unique ID securely
4. Start logging your mood!

### Daily Use
1. Open the app daily
2. Quick mood log takes 30 seconds
3. Optionally add details for more XP
4. View your progress and insights

### Earning XP
- Daily check-in: +50 XP
- Adding emotion tags: +15 XP
- Adding notes: +10 XP
- Morning logging: +10 XP bonus
- Evening logging: +10 XP bonus
- Using toolkit: +20 XP per use
- Streak bonuses: +100/+250/+500 XP

### Using Toolkit
- **Breathing Exercise**: Follow the animated circle
- **Journaling**: Respond to daily prompts
- **Grounding**: Practice 5-4-3-2-1 technique
- All exercises award XP when completed

### Viewing Progress
- **Dashboard**: Real-time stats and current streak
- **Trend Chart**: 30-day mood visualization
- **Calendar**: Heatmap of all logged days
- **Monthly Stats**: Average, trend, and insights

### Data Management
- Export data anytime from Settings
- Download includes all entries and user data
- Use exported data to share with therapist
- Import not supported (privacy by design)

## Privacy & Security

- **No Account Creation**: No email, no password
- **Local Storage**: All data stays on your device
- **No Tracking**: Zero analytics or tracking scripts
- **No External Calls**: Completely offline-capable
- **User Control**: Delete account anytime

## Technical Details

### Technologies Used
- Vanilla JavaScript (no frameworks)
- CSS3 with custom properties
- LocalStorage API for data persistence
- SVG for charts and visualizations
- PWA manifest for installability

### Data Storage
All data is stored in browser LocalStorage:
- `moodshift_user`: User profile and preferences
- `moodshift_entries_[USER_ID]`: All mood entries
- `moodshift_theme`: Theme preference

### Performance
- Lightweight: ~50KB total
- No external dependencies
- Instant load times
- Offline-capable

## Customization

### Changing Colors
Edit the CSS variables in `styles.css`:
```css
:root {
    --primary: #4ECDC4;      /* Main brand color */
    --secondary: #FF6B6B;    /* Accent color */
    --success: #95E1D3;      /* Success states */
    /* ... more variables */
}
```

### Adding Features
The app is modular and easy to extend:
- Add new toolkit exercises in `showToolkit()`
- Create new rewards in `showRewards()`
- Modify XP calculations in `addMoodEntry()`

## Troubleshooting

### Data Not Persisting
- Check browser's LocalStorage isn't disabled
- Some browsers clear storage in private/incognito mode
- Export data regularly as backup

### ID Lost
- No recovery possible (by design for privacy)
- Can create new account
- Previous data inaccessible without ID

### App Not Loading
- Check browser console for errors
- Ensure JavaScript is enabled
- Try different browser
- Clear cache and reload

## Support

For issues or questions:
1. Check browser console for errors
2. Try exporting and re-importing data
3. Create new account as last resort

## License

Free to use and modify for personal or commercial purposes.

## Credits

Built with care for mental health and wellbeing.
Designed with accessibility and privacy as core values.

---

**Important Disclaimer**: This app is not a replacement for professional mental health care. If you're experiencing severe distress, please reach out to a mental health professional or use the crisis resources provided in the app.
