# Web Servers

This directory contains minimal web-servers in common scripting languages.
These are designed to expose the `games` directory at http://localhost:8000/
so that you can debug your creation in the browser more easily. This is
needed because some browsers refuse to store data in localSettings when
serving files from a file:/// url. Simply start one of these servers
and use the http://localhost:8000/ address instead.

The simplest option needs nothing but Python 3, which comes with macOS and
most Linux systems. From the repository root:

    cd games && python3 -m http.server 8000 --bind 127.0.0.1

The Ruby server below is optional. It needs the WEBrick gem, which Ruby
hasn't shipped since 3.0, so run `gem install webrick` first.

For example, the ruby server (requires Ruby and the webrick gem):

    ruby serve.rb

Or on a unix-type machine;

    ./serve.rb

If you have a minimal (< 20 lines) web server that can do this job in another
language, please ping me and I'll add it here. I am particularly interested in
servers that will run out of the box on Windows. I will not include .exe files,
however.
