# R22 static website command-reference update

Upload commands.html and both assets JavaScript files at their matching existing
paths in the bizzybot.app **website repository**. Keep all other pages, styling,
images, API settings, domain and DNS configuration unchanged. Do not upload
these files into either Railway bot or dashboard repository. Commit and deploy
the website using your existing process; reload the command reference and
check the Games & Events and Activity & Invites categories. This patch updates
documentation only, not live API connectivity, OAuth, or dashboard code.
The separately delivered R22 bot patch must be deployed before the new
documented commands work. Command examples use comma, as configured in the
previous website catalog. Access still depends on the server's bot settings.
