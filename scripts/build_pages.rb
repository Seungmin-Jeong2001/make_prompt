require "fileutils"
require "rdoc"
require "rdoc/markdown"
require "rdoc/markup/to_html"

root = File.expand_path("..", __dir__)
output = File.join(root, "dist")
guide_source = File.join(root, "docs", "guide.md")
options = RDoc::Options.new
options.pipe = true
options.output_decoration = false
guide = RDoc::Markdown.parse(File.read(guide_source, encoding: "UTF-8"))
                      .accept(RDoc::Markup::ToHtml.new(options))

FileUtils.rm_rf(output)
FileUtils.cp_r(File.join(root, "public"), output)
FileUtils.cp(guide_source, output)
File.write(File.join(output, "guide.html"), <<~HTML, encoding: "UTF-8")
  <!doctype html>
  <html lang="ko">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#f4f6f8">
    <title>사용법 · 자소서 작업실</title>
    <link rel="stylesheet" href="./style.css">
  </head>
  <body>
    <header class="topbar">
      <div class="shell topbar-inner">
        <a class="brand" href="./"><span class="brand-icon" aria-hidden="true">✎</span>자소서 작업실</a>
        <a class="button button-secondary button-link" href="./">작업실로 돌아가기</a>
      </div>
    </header>
    <main class="shell guide-shell">
      <article class="card guide-content">
        #{guide}
        <p class="guide-source"><a href="./guide.md" download>사용법 Markdown 내려받기</a></p>
      </article>
    </main>
  </body>
  </html>
HTML
puts "GitHub Pages files built in dist/"

