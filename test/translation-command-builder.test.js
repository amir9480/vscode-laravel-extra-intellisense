'use strict';

const assert = require('node:assert');
const { test } = require('node:test');
const {
    escapePhpSingleQuoted,
    buildTranslationCommandChunks,
    mergeTranslationGroupResults
} = require('../out/translation-command-builder.js');

test('escapePhpSingleQuoted escapes backslashes and single quotes', () => {
    assert.strictEqual(escapePhpSingleQuoted("it's"), "it\\'s");
    assert.strictEqual(escapePhpSingleQuoted("a\\b"), "a\\\\b");
    assert.strictEqual(escapePhpSingleQuoted("plain"), "plain");
});

test('buildTranslationCommandChunks keeps every command short', () => {
    const groups = [];
    for (let i = 0; i < 2000; i++) {
        groups.push('filament::pages/auth/very/long/group/path/number-' + i);
    }
    const commands = buildTranslationCommandChunks(groups, 3000);
    assert.ok(commands.length > 10, 'should be split into multiple commands');
    for (const command of commands) {
        assert.ok(command.length <= 3100, 'command too long: ' + command.length);
    }
    // Rebuilding the full entry list from the chunks must reproduce all groups.
    const joined = commands.map(c =>
        c.replace('echo json_encode([', '').replace(']);', '')
    ).join(',');
    assert.strictEqual(joined.split(',').length, groups.length);
});

test('buildTranslationCommandChunks groups with quotes stay valid PHP', () => {
    const commands = buildTranslationCommandChunks(["we'ird\\group"]);
    assert.strictEqual(
        commands[0],
        "echo json_encode(['we\\'ird\\\\group' => __('we\\'ird\\\\group')]);"
    );
});

test('mergeTranslationGroupResults merges chunk results', () => {
    const merged = mergeTranslationGroupResults([
        '{"a": {"key1": "v1"}}',
        '{"b": {"key2": "v2"}}'
    ]);
    assert.deepStrictEqual(merged, { a: { key1: 'v1' }, b: { key2: 'v2' } });
});
