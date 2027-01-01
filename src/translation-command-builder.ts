'use strict';

/**
 * Pure helpers to build the PHP command that loads translation groups.
 *
 * The number of translation groups can be huge (e.g. projects using Filament
 * or large vendor packages), so building a single "echo json_encode([...])"
 * command produces a command line that exceeds the Windows cmd.exe 8191
 * characters limit ("The command line is too long.").
 *
 * These helpers split the groups into several safe, short commands and
 * properly escape the group names inside PHP single-quoted strings
 * (in PHP single quotes only the backslash and the single quote are special).
 */

const MAX_COMMAND_LENGTH = 3000;

/**
 * Escape a string to be safely embedded in a PHP single-quoted string.
 */
export function escapePhpSingleQuoted(value: string): string {
    return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

/**
 * Build one PHP command per chunk of translation groups, so that no command
 * exceeds maxChars characters (cmd.exe on Windows fails above 8191 chars,
 * and the wrapper code around the user code is also part of the line).
 */
export function buildTranslationCommandChunks(translationGroups: Array<string>, maxChars: number = MAX_COMMAND_LENGTH): Array<string> {
    const commands: Array<string> = [];
    let entries: Array<string> = [];
    let length = 0;

    const flush = () => {
        if (entries.length > 0) {
            commands.push("echo json_encode([" + entries.join(",") + "]);");
            entries = [];
            length = 0;
        }
    };

    for (const transGroup of translationGroups) {
        const escaped = escapePhpSingleQuoted(transGroup);
        const entry = "'" + escaped + "' => __('" + escaped + "')";
        if (entries.length > 0 && length + entry.length + 1 > maxChars) {
            flush();
        }
        entries.push(entry);
        length += entry.length + 1;
    }
    flush();

    return commands;
}

/**
 * Merge the results of the chunked commands back into one map of
 * translation group => translations.
 */
export function mergeTranslationGroupResults(results: Array<string>): any {
    const merged: any = {};
    for (const result of results) {
        Object.assign(merged, JSON.parse(result));
    }
    return merged;
}
