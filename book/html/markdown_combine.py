import os

import argparse

# Parse command line arguments
parser = argparse.ArgumentParser(description='This script combines the contents of multiple markdown files into a single file. Usage: python markdown_combine.py -f [input file]')
parser.add_argument('-f', '--file', help='Specify an input file')
args = parser.parse_args()

# Check if a file name was provided, otherwise use 'content.txt'
input_file = args.file if args.file else 'content.txt'

# If the input file doesn't exist, create it based on all markdown files in the current directory
if not os.path.exists(input_file):
    with open(input_file, 'w') as file:
        markdown_files = sorted([f for f in os.listdir() if f.endswith('.md')])
        file.write('\n'.join(markdown_files))

# Read the list of files from the input file
with open(input_file, 'r') as file:
    file_list = [line.strip() for line in file.read().splitlines()]

# Combine the contents of the markdown files
combined_content = ''
for file_name in file_list:
    with open(file_name, 'r') as file:
        combined_content += file.read()
        combined_content += '\n\n'

# Write the combined content to the output file
with open('combined_manual.md', 'w') as file:
    file.write(combined_content)
