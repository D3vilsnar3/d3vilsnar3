---
title: How I created my first Discord Bot (using JavaScript)
slug: how-i-created-my-first-discord-bot
date: 2020
tags: javascript, discord, nodejs
summary: A walkthrough of building a Discord bot from scratch in JavaScript: registering it, wiring up commands and events, and getting it running.
---

During the quarantine, I spent some of my free weekend time gaming with my friends. While gaming, we talked to each other on **Discord** to discuss in-game tactics and other fun things. I was using Discord after a long time and was surprised by how much the software had developed.

For those of you who don't know what Discord is, it is a platform to create communities, ranging from gamers to education and businesses. It is also a VoIP (Voice over IP) application where people can talk to each other. Recently they also added video chat and screen sharing, similar to what you see in Skype, Google Meet and others. Discord has around 250 million registered users right now.

So my friends and I decided to revamp the Discord server we created long back just for in-game chatting. We added more roles, text channels and voice channels. Roles are basically a defined set of permissions with a name. You can assign roles to people joining your server to control the content they see. We also added some Discord bots, like music bots and moderation bots. So what are Discord bots?

Discord bots are bots that run only on Discord. They help with moderation, chat systems, audio streaming and much more. Music bots can play songs from your Spotify playlist, YouTube and so on. Game bots provide entertainment in the server. Moderation bots automate things like spam control and player moderation (kick/ban/mute).

After I invited various bots into my server, I grew curious about how they work and how they are made. I found the documentation for [Discord.js](https://discord.js.org/#/), the library used to create a Discord bot, and did some research.

So let's get down to business and create our first Discord bot.

## Prerequisites

### Dependencies

- This article expects you to have minimum knowledge of creating Node applications.
- Node installed (version 12.18 or above).
- The discord.js node module.

### Working directory

Create a Node application with the discord.js module imported. We will expand the file structure as we develop the bot.

## Creating the application

Go to the [Discord Developer Portal](https://discord.com/developers) and create a new application. The name of the application will be the name of the bot.

Now in the **Bot** section, add a bot to your application. Record the secret *token* in the Bot section somewhere safe, and make sure no one gets access to it.

Your bot is now registered with Discord!

Now let's invite the bot to your server. Go to **OAuth2** and check *bot* in scopes. The URL generated there is the invite link for your newly created bot. Go ahead and invite it to your server!

## Coding your bot

### A short sample

Let's start by creating a bot that listens to a single command.

In your working directory, import the discord.js module. Create the *index.js* file and enter the following code:

```
const Discord = require('discord.js');
const client = new Discord.Client();

client.on('ready', () => {
   console.log(`Logged in as ${client.user.tag}!`);
});

client.on('message', msg => {
   if (msg.content === 'ping') {
     msg.reply('Pong!');
   }
});

client.login('secret token here');
```

This is a simple snippet that makes the bot listen for the command "ping" and reply "pong" to it.

What this code does is import the *discord.js* module, then create an instance of a Discord `client`. The ready event is crucial: only after it fires will your bot start reacting to information. After that, there is a listener for the "ping" command and the reply for it.

Earlier we recorded a secret token from the bot page. Put it in the client login field.

Now run the code. The bot is online. Since we've already invited it to our server, test it out there!

### A deeper look

Now that we've created a simple bot, let's look at it more closely. This code only works for a single command, and there are lots of other things that can be added to the bot. It is better to follow a basic structure so more commands and events can be added.

I've created a Discord bot boilerplate and uploaded it to this git repo: [Discord Bot Boilerplate](https://github.com/accubits-tech/discord-bot)

After you've cloned the repository, let's take a look at the *index.js* file.

```
const {
    token,
    prefix
} = require("./config");
const {
    Client,
    Collection
} = require("discord.js");

const client = new Client({
    disableEveryone: true,
    disabledEvents: ["TYPING_START"]
});

client.prefix = new Object();
client.prefix["default"] = prefix;
client.commands = new Collection();
const commands = require("./structures/command");
commands.run(client);
const events = require("./structures/events");
events.run(client);
client.login(token);
```

In this code, we take the *token* and *prefix* from config.json. The prefix is needed to recognize commands among the other messages users send to the text channel. The default prefix in this code is "_", so a command is invoked by typing `_command`.

The Client and Collection are taken from the *discord.js* module. The Collection utility class extends JavaScript's native `Map` class, so it has all the features of `Map` and more. The next lines create a `client` instance and disable some unwanted events like the "typing start" event.

The prefix is loaded and set as the default prefix of the client. A collection is created for the commands. We get the list of commands from the file *command.js* and the list of events from *events.js*, and we'll discuss those files next. We add these commands and events to the `client` and start it with `client.login`.

Now let's check out the *command.js* file in the structures directory of the repo:

```
const { readdirSync } = require("fs");
const { join } = require("path");
const filePath = join(__dirname, "..", "commands");

module.exports.run = (client) => {
    for (const cmd of readdirSync(filePath).filter(cmd => cmd.endsWith(".js"))) {
        const prop = require(`${filePath}/${cmd}`);
        client.commands.set(prop.help.name, prop);
    }

    console.log(`Loaded ${client.commands.size} commands!`);
}
```

This file takes the list of all the commands in the *commands* directory. To add more commands to the bot, all you have to do is add the code to the *commands* directory and they are added to the client. The code also prints the number of commands loaded.

The *events.js* file is similar to *command.js*. It lists all the events in the *events* directory of the repo and prints the number of events loaded.

```
const { readdirSync } = require("fs");
const { join } = require("path");
const filePath = join(__dirname, "..", "events");

module.exports.run = (client) => {
    const eventFiles = readdirSync(filePath);
    for (const eventFile of eventFiles) {
        const event = require(`${filePath}/${eventFile}`);
        const eventName = eventFile.split(".").shift();
        client.on(eventName, event.bind(null, client));
    }
    console.log(`Loaded ${eventFiles.length} events!`);
}
```

### Events

Let's check out the events in the *events* directory. The first event, *message*, triggers whenever a message is sent in any channel of a server.

```
module.exports = async (client, message) => {
    if (!message.guild || message.author.bot) return;
    const args = message.content.split(/ +/g);
    const command = args.shift().slice(1).toLowerCase();
    const cmd = client.commands.get(command);
    if(!cmd) return;
    cmd.run(client, message, args);
}
```

Whenever a message is sent, the bot checks whether it was sent to the bot individually or by the bot itself. The event is ignored in either case.

Next, the bot checks the prefix of the message against the prefix defined in the client. This is how a bot recognizes commands sent to the server. It gets the matching command from the client's command list and runs it.

The message event can be modified to let the bot record how active each person in the server is. It can also be used to create an XP/level system.

The other event is *ready*, which is invoked whenever the bot comes up.

### Commands

The commands directory has a single command, *ping*. It is similar to the earlier ping command, but it also returns the user's ping in the reply.

```
module.exports.run = (client, message, args) => {
    message.reply(`Pong! ${client.ws.ping.toFixed(2)}ms`);
}

module.exports.help = {
    name: "ping",
    description: "Just a Ping",
    private: false
}
```

Every command has its own description and name. The `private` parameter restricts which kinds of users can use the command, and you can add more parameters to specify exactly who has access.

This is a basic structure you can follow to create your own Discord bot with multiple commands and events.

## Dev notes

- Adding a database to the bot's code is a good way to record data such as level system/XP, user activity and so on.
- Scheduled scripts can send a morning message or birthday wishes if the data is available.
- Adding NLP features can make the bot more intelligent, almost like a human manager for the server.
- Commands can also fetch the latest information from websites using web scraping.
- A cheat sheet of Discord's event listeners can be found [here](https://gist.github.com/koad/316b265a91d933fd1b62dddfcc3ff584).

## Conclusion

If you want to expand your bot, you can implement more commands and events by checking the documentation for [discord.js](https://discord.js.org/#/), which is well structured. There's also the [Discord API documentation](https://discord.com/developers/docs/intro) if you want to look into other parts of the Discord API. While creating a bot, [this set of guidelines](https://github.com/meew0/discord-bot-best-practices/blob/master/README.md) can help you build a better one.

After using Discord for some time now, I prefer it over other communication apps like Skype and Google Meet because of its attractive UI and ease of use. Large communities are hard to manage, but with Discord bots, moderation and entertainment can be automated.

## References

- [discord.js documentation](https://discord.js.org/#/)
- [My gist](https://gist.github.com/D3vilsnar3/4a383468d1fd6b970430647f7640c13b)
- [Discord API documentation](https://discord.com/developers/docs/intro)

Originally published on [Medium](https://medium.com/@thewholeworldfun/how-i-created-my-first-discord-bot-using-javascript-b6d48385751a).
