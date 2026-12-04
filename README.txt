MS MEDIA website – setup

1. Upload this whole folder to a Git repo (GitHub) and connect it to Netlify
   (Add new site > Import from Git). Do not drag-and-drop the folder.
2. Netlify > Site configuration > Environment variables:
   add ADMIN_PASSWORD = a strong password of 8+ characters. Then redeploy.
3. Owner page: yourwebsite.com/owner (bookmark it on the phone).
   Anyone without the password only sees a sign-in box.
To change the password later, change ADMIN_PASSWORD and redeploy. Everyone is signed out.

4. The supplied event photographs are included in public/assets/event-01.webp through event-14.webp and displayed in the public gallery.
