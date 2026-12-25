<img src="icons/icon128.png" width="80" alt="Which Account? logo">

# Which Account?

A Chrome extension that remembers which Google account you used to sign in to each site, so you don't create a duplicate account by picking the wrong one.

![Usual account highlighted on Google's chooser](screenshots/chooser.png)
![Reminder on the website](screenshots/reminder.png)
![Extension popup](screenshots/popup.png)

## Features
- Saves the Google account you pick or type at sign-in
- Shows a reminder when you return to the site
- Highlights your usual account on Google's chooser
- Search, delete, add or import entries from the popup

## Install
1. Download this repository (**Code > Download ZIP**) and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the folder that contains `manifest.json`.

## Privacy and permissions
Records (site, Google email, time) are stored in `chrome.storage.local` in your browser. There is no server. The extension does not read or save passwords or tokens. The records are not encrypted by the extension.

It asks for access to all sites to show reminders and detect sign-ins. It also uses `tabs`, `webNavigation`, `storage` and `scripting`.

## Limitations
- One-tap "Continue as..." and silent sign-ins are not captured.
- An account is saved when you select it, even if you then cancel.
- Importing old logins is best-effort: check each entry before saving.
- Changes to Google's sign-in page can break detection.
