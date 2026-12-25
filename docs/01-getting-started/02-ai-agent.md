# Set up with an AI agent

Claude Code can run the [setup script](01-setup-script.md) with you through the `setup-idstead` skill in this repository. Choose this path when you use Claude Code and want it to collect the answers, read the dry run and fix problems with you.

## Prerequisites

- Everything under [Prerequisites](README.md#prerequisites).
- [Claude Code](https://claude.com/claude-code) installed.
- The [environment variables](README.md#environment-variables) set in `.env` or your secret manager. The agent never writes secrets for you.

## Steps

1. Open the repository in Claude Code:

    ```sh
    claude
    ```

2. Ask it to "set up Idstead with the setup-idstead skill", or type the slash command:

    ```text
    /setup-idstead
    ```

3. Answer its questions: the site domain and the admin email. The skill (`.claude/skills/setup-idstead/SKILL.md`) has the agent:
    - write the answers file;
    - run the dry run and go through what it reports with you;
    - run `apply` only after you confirm;
    - hand the next steps back to you.

The agent never writes your secrets into files or into the chat. When a variable is missing, it asks you to add it to `.env` or your secret manager yourself.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| Claude Code does not know the skill | Start Claude Code from the repository root, so it loads `.claude/skills/`. |
| The dry run stops on missing variables | Add them yourself, then ask the agent to run the dry run again. |

## Next steps

- [After setup](04-after-setup.md): the dashboard steps still need you.

---

[← Previous: Set up with the setup script](01-setup-script.md) · [Index](../README.md) · [Next: Set up by hand →](03-manual-setup.md)
