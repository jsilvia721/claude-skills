# claude-skills

A collection of [Claude Code](https://claude.com/claude-code) skills I've built and want to share. Each skill lives in its own top-level directory and is self-contained — copy the ones you want into your own `~/.claude/skills/` (or a project's `.claude/skills/`) and Claude Code will pick them up.

> **What's a skill?** A skill is a folder containing a `SKILL.md` file (instructions + a `name`/`description` frontmatter block that tells Claude when to use it), optionally bundled with scripts or other resources. See the [Claude Code skills docs](https://docs.claude.com/en/docs/claude-code/skills) for details.

## Skills

| Skill | What it does |
|-------|--------------|
| [`goalify`](./goalify) | Compiles a rough natural-language request into a concise, verifiable `/goal` condition for Claude Code — or returns a tighter one-shot prompt when a goal would be overkill. |

## Installing a skill

Skills are loaded from `~/.claude/skills/` (available in every project) or a project's local `.claude/skills/` (that project only). To install one from this repo, copy its directory into either location.

**User-level (recommended for personal skills):**

```bash
git clone https://github.com/jsilvia721/claude-skills.git
cp -R claude-skills/goalify ~/.claude/skills/
```

**Project-level:**

```bash
cp -R claude-skills/goalify /path/to/your-project/.claude/skills/
```

After copying, the skill is available immediately — invoke it by name (e.g. `/goalify`) or just describe what you want and Claude will route to it based on the skill's `description`.

To update later, re-pull this repo and re-copy the directory.

## Contributing / reuse

These are shared under the [MIT License](./LICENSE) — use, adapt, and redistribute freely. Issues and suggestions welcome.
