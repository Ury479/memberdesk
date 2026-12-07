# Third-party notices and provenance

## Guizang presentation template

The interactive deck adapts the Swiss template and presenter runtime from guizang-ppt-skill, https://github.com/op7418/guizang-ppt-skill. The installed source includes the GNU Affero General Public License version 3. Its full text is retained in `ppt/LICENSE-AGPL-3.0.txt`. The template source is preserved in `tools/templates/guizang/assets/template-swiss.html`. The adapted readable source is `ppt/index.html`; the modifications are expressed in `tools/build-deck.mjs` and `tools/deck-data.mjs`.

Changes made on 24 November 2026 include English slides and controls, local assets, MemberDesk content and screenshots, adjusted text sizes, and optional appendix timing. The modified template/presenter code retains the upstream AGPL license. No warranty is provided for that code. The independent application source in `app/` does not incorporate the presentation runtime. This delivery does not grant a new license over the student's original project work or instructor's document template.

## Motion animation runtime

The local bundle `ppt/assets/motion.min.js` identifies Motion 11.11.17 and its original npm module path in its header. Its accompanying upstream license is retained as `ppt/assets/MOTION-LICENSE.txt`. The same runtime is included with the source presentation template. No remote CDN is needed when presenting.

## Architecture reference

The public repository https://github.com/liyupi/user-center-backend-public was consulted for the familiar baseline category of registration, login and user query. No source code, course content, interface asset or database schema was copied from it. See the report for the distinction between architecture inspiration and implemented functionality.

## Authoring and testing tools

Python-docx, LibreOffice, PptxGenJS and Playwright were used to author or verify artifacts. They are not application runtime dependencies. Playwright 1.62.1 and Chromium 151.0.7922.34 were used for the supplied browser evidence. The application was tested on Node.js 22.23.1. The original instructor form's layout and structure were retained for the proposal.
