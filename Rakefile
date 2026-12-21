require "date"
require "yaml"

desc "创建文章，例如 bundle exec rake post title='模型部署' slug=model-deployment"
task :post do
  title = ENV.fetch("title", "").strip
  slug = ENV.fetch("slug", title).downcase.gsub(/[^[:alnum:]]+/, "-").sub(/^-/, "").sub(/-$/, "")
  abort "请提供文章标题和有效的 slug" if title.empty? || slug.empty?

  date = Date.iso8601(ENV.fetch("date", Date.today.iso8601))
  path = "_posts/#{date}-#{slug}.md"
  metadata = { "layout" => "post", "title" => title,
               "subtitle" => ENV.fetch("subtitle", ""), "tags" => [] }
  File.open(path, "wx") { |file| file.write(metadata.to_yaml + "---\n\n") }
  puts path
rescue Date::Error
  abort "请使用 YYYY-MM-DD 格式的日期"
rescue Errno::EEXIST
  abort "文章已存在，未覆盖 #{path}"
end

desc "启动本地预览"
task :preview do
  sh "bundle exec jekyll serve"
end
